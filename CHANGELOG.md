# Changelog

## [1.0.0] - 2026-12-30

### Added
- First release of MotionViewer, a single QuickLook plugin that previews PAG, SVGA, Alpha Video, and Galacean Effects in one WebView2 panel
- Format takeover menu with priority 101, per-format toggles, immediate application, configurable `MotionViewer.formats` file, and fallback to the standalone viewers when a format is disabled
- Shared WPF shell and WebView2 player controls: playback/frame stepping, timeline, volume, background cycle/long-press palette, Info & Performance panel, File Structure panel, options menus, canvas zoom/pan, and PNG export
- Bilingual README with real panel screenshots, build/test scripts, editorial release notes, and CI release pipeline
- Self-contained source layout with all four format modules and shared MotionViewer.Core, plus test samples and automated menu/screenshot verification