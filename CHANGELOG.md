# Changelog

## [1.1.0] - 2026-12-31

### Added
- Added the F-key inspector per format (layers, SVGA keys, Alpha channels or GE scene nodes) with search and detail views
- Added Alpha Video YYEVA metadata reading and selectable detection policy controls

### Changed
- Consolidated the aggregate viewer onto shared MotionCore and the four synced format module snapshots so common shell, toolbar and performance fixes are shared with standalone viewers at build time
- Replaced Windows icon font glyphs with inline SVG icons

### Fixed
- Restored literal tab indentation in the solution configuration file so CI MSBuild parsing succeeds

### Documentation
- Added the interactive landing page with four live format previews, folder marquee selection and damped cursor, and unified plugin navigation links

# Changelog

## [1.0.0] - 2026-12-30

### Added
- First release of MotionViewer, a single QuickLook plugin that previews PAG, SVGA, Alpha Video, and Galacean Effects in one WebView2 panel
- Format takeover menu with priority 101, per-format toggles, immediate application, configurable `MotionViewer.formats` file, and fallback to the standalone viewers when a format is disabled
- Shared WPF shell and WebView2 player controls: playback/frame stepping, timeline, volume, background cycle/long-press palette, Info & Performance panel, File Structure panel, options menus, canvas zoom/pan, and PNG export
- Bilingual README with real panel screenshots, build/test scripts, editorial release notes, and CI release pipeline
- Self-contained source layout with all four format modules and shared MotionViewer.Core, plus test samples and automated menu/screenshot verification