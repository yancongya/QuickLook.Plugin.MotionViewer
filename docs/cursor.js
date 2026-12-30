// A pointer with a little mass. The chip springs after the real cursor
// instead of tracking it rigidly, and leans into the direction of travel.
(() => {
  const doc = document;
  const root = doc.documentElement;
  if (root.classList.contains('mv-cursor')) return;
  const coarse = matchMedia('(pointer: coarse)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (coarse.matches) return;

  const pointer = doc.createElement('div');
  pointer.className = 'mv-pointer';
  pointer.setAttribute('aria-hidden', 'true');
  pointer.innerHTML = '<span class="mv-trail"></span><span class="mv-chip"><i class="mv-corner"></i><i class="mv-dot"></i></span><span class="mv-bar"></span>';
  doc.body.append(pointer);

  const chip = pointer.querySelector('.mv-chip');
  const trail = pointer.querySelector('.mv-trail');
  root.classList.add('mv-cursor');

  let tx = 0, ty = 0, cx = 0, cy = 0, px = 0, py = 0;
  let lastTx = 0, lastTy = 0, tilt = 0, scale = 1, speed = 0;
  let state = 'default', pressed = false, on = false, ready = false, raf = 0, last = 0;
  // While a marquee is being drawn the chip has to sit exactly under the
  // real pointer, otherwise the selection box and the cursor disagree.
  let precise = false;

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // Frame rate independent damping: the chip eases toward the real cursor.
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.pow(1 - rate, dt * 60));
  const baseScale = () => state === 'link' ? 1.34 : state === 'text' ? 0.15 : 1;

  function paint() {
    chip.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
    trail.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)';
    trail.style.opacity = (clamp(speed / 2200, 0, 1) * 0.55).toFixed(3);
  }

  function frame(now) {
    raf = 0;
    // The rAF timestamp is the frame start, which can predate the moment we
    // woke the loop. Keep dt positive or the damping term blows up.
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;
    const chipRate = reduce.matches || precise ? 1 : 0.2;
    const trailRate = reduce.matches || precise ? 1 : 0.11;
    cx = damp(cx, tx, chipRate, dt);
    cy = damp(cy, ty, chipRate, dt);
    px = damp(px, tx, trailRate, dt);
    py = damp(py, ty, trailRate, dt);
    const vx = (tx - lastTx) / dt;
    const vy = (ty - lastTy) / dt;
    lastTx = tx;
    lastTy = ty;
    speed = Math.sqrt(vx * vx + vy * vy);
    const want = reduce.matches ? 0 : clamp(vx * 0.011, -13, 13);
    tilt = damp(tilt, want, 0.11, dt);
    scale = damp(scale, baseScale() * (pressed ? 0.84 : 1), 0.16, dt);
    paint();
    const settled = Math.abs(cx - tx) < 0.05 && Math.abs(cy - ty) < 0.05 &&
      Math.abs(px - tx) < 0.05 && Math.abs(py - ty) < 0.05 &&
      Math.abs(tilt) < 0.05 && Math.abs(scale - baseScale() * (pressed ? 0.84 : 1)) < 0.002 && speed < 30;
    if (!settled) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf) return;
    raf = requestAnimationFrame(frame);
  }

  function caretInText() {
    try {
      const p = doc.caretPositionFromPoint ? doc.caretPositionFromPoint(tx, ty) : null;
      if (p && p.offsetNode && p.offsetNode.nodeType === 3) return true;
    } catch (e) { }
    try {
      const el = doc.elementFromPoint(tx, ty);
      if (!el) return false;
      if (el.closest('input,textarea,[contenteditable]')) return true;
      const cs = getComputedStyle(el);
      return cs.userSelect !== 'none' && el.childElementCount === 0 && !!el.textContent.trim();
    } catch (e) { return false; }
  }

  const INTERACTIVE = 'a[href],button,summary,label[for],[role="button"],[onclick],input[type="button"],input[type="submit"]';

  function setState(next) {
    if (next === state) return;
    state = next;
    pointer.dataset.state = next;
  }

  doc.addEventListener('mousemove', e => {
    if (!ready) {
      tx = cx = px = e.clientX;
      ty = cy = py = e.clientY;
      lastTx = tx;
      lastTy = ty;
      ready = true;
      paint();
    }
    tx = e.clientX;
    ty = e.clientY;
    if (!on) {
      on = true;
      pointer.dataset.on = '1';
    }
    const el = e.target;
    if (el && el.closest) {
      if (el.closest(INTERACTIVE)) setState('link');
      else if (el.closest('input,textarea,[contenteditable]')) setState('text');
      else setState(caretInText() ? 'text' : 'default');
    }
    wake();
  }, { passive: true });

  doc.addEventListener('mousedown', () => { pressed = true; wake(); }, { passive: true });
  doc.addEventListener('mouseup', () => { pressed = false; wake(); }, { passive: true });
  doc.addEventListener('mouseleave', () => { on = false; delete pointer.dataset.on; }, { passive: true });
  doc.addEventListener('mouseenter', () => { if (ready) { on = true; pointer.dataset.on = '1'; } }, { passive: true });
  window.addEventListener('blur', () => { on = false; delete pointer.dataset.on; }, { passive: true });

  window.mvCursor = {
    // The player runs in its own document, so the host hides its own chip
    // while the pointer is over the frame.
    suspend() { pointer.dataset.off = '1'; },
    resume() { delete pointer.dataset.off; },
    // A marquee needs the chip to track the pointer exactly.
    precise(on) {
      precise = on;
      pointer.dataset.precise = on ? '1' : '0';
      if (on) {
        cx = tx; cy = ty; px = tx; py = ty;
        tilt = 0; speed = 0;
        scale = 1;
      }
      wake();
    },
    state() { return state; }
  };
})();
