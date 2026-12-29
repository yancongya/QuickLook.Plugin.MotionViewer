"""Bake Cinetic v3's sweep timings for the web camera. No toolkit needed at runtime."""
import json, sys
from pathlib import Path
base = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(sys.argv[1]) / 'scripts'))
from motion import sweep
shots = [[round(float(v), 5) for v in sweep(i / 120, [0.68,0.79,0.9,1.0], .68, attack=.29)] for i in range(121)]
(base/'docs/shots.js').write_text('window.shots = ' + json.dumps(shots) + ';\n', encoding='utf8')
