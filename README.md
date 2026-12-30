# QuickLook.Plugin.MotionViewer

<p align="center">
  <img src="docs/assets/motion-logo.svg" width="96" height="96" alt="MotionViewer logo">
</p>

<p align="center">
  <a href="https://github.com/yancongya/QuickLook.Plugin.MotionViewer/releases"><img src="https://img.shields.io/github/v/release/yancongya/QuickLook.Plugin.MotionViewer?label=release" alt="Release"></a>
  <a href="https://github.com/yancongya/QuickLook.Plugin.MotionViewer/actions/workflows/build.yml"><img src="https://github.com/yancongya/QuickLook.Plugin.MotionViewer/actions/workflows/build.yml/badge.svg?branch=master" alt="Build"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yancongya/QuickLook.Plugin.MotionViewer?label=license" alt="License"></a>
  <img src="https://img.shields.io/badge/QuickLook-4.x-4a6fa5" alt="QuickLook 4.x">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078d4" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/WebView2-4%20formats-005ad9" alt="WebView2 · 4 formats">
</p>

<p align="center"><a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a></p>

A [QuickLook](https://github.com/QL-Win/QuickLook) plugin that previews **PAG** ([libpag](https://github.com/Tencent/libpag)), **SVGA** ([SVGAPlayer-Web](https://github.com/yyued/SVGAPlayer-Web)), **Alpha Video** ([Tencent VAP](https://github.com/Tencent/vap) / [ByteDance AlphaPlayer](https://github.com/bytedance/AlphaPlayer) / [YYEVA](https://github.com/yylive/YYEVA)), and **Galacean Effects** ([effects-runtime](https://github.com/galacean/effects-runtime)) in one WebView2 panel. [Try MotionViewer online](https://yancongya.github.io/QuickLook.Plugin.MotionViewer/)

## Related repositories

| Repository | Description |
| --- | --- |
| [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) | Development and release guidelines (Agent Skill) for the plugin family |
| [QuickLook.Plugin.PagViewer](https://github.com/yancongya/QuickLook.Plugin.PagViewer) | PAG animation preview plugin |
| [QuickLook.Plugin.SvgaViewer](https://github.com/yancongya/QuickLook.Plugin.SvgaViewer) | SVGA animation preview plugin |
| [QuickLook.Plugin.AlphaVideoViewer](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer) | Alpha-channel transparent video preview plugin |
| [QuickLook.Plugin.PluginManager](https://github.com/yancongya/QuickLook.Plugin.PluginManager) | Plugin manager for QuickLook's data folder |
| [QuickLook](https://github.com/QL-Win/QuickLook) | QuickLook host application |

## Features

- **Four formats in one plugin**: PAG (libpag WASM), SVGA 1.x/2.x, Alpha Video (VAP metadata or pixel probing with WebGL compositing), and Galacean Effects (scene JSON or Export Web ZIP via `@galacean/effects` 2.11.2)
- **Format takeover menu**: priority 101; turn individual formats on or off in the toolbar menu. Disabled formats fall back to other plugins, including the four standalone viewers
- **Shared player controls**: play/pause, frame stepping, timeline seeking, volume/mute, loop, auto-hiding controls, and format-specific options
- **Canvas and backgrounds**: Ctrl+wheel zoom, drag to pan, double-click to reset; short click cycles the background, hold for ~450 ms or right-click opens the full palette
- **Info & Performance panel** (`L`): format-specific dimensions, duration, FPS, render pressure, and frame-time profiling in a draggable overlay
- **File Structure panel** (`F`): inspect layers, resources, markers, and scene nodes with search and detail views
- **Export**: save the current frame as PNG beside the source file; copy the captured frame to the clipboard with `Ctrl+C`
- **Bilingual UI**: follows the system language (Chinese/English)

## Preview

These images are generated from the real WPF/WebView2 panel by `Scripts/capture-screenshots.ps1` (1000×700 CSS viewport at 2×, `galaceaneffectsviewer/Samples/find-flower.zip`).

| Playback & timeline | Info & performance | File structure | Playback options |
| --- | --- | --- | --- |
| ![Playback and timeline](docs/assets/real-playback.en.png) | ![Info and performance](docs/assets/real-info.en.png) | ![File structure](docs/assets/real-structure.en.png) | ![Playback options](docs/assets/real-options.en.png) |

## Installation

1. Download `QuickLook.Plugin.MotionViewer.qlplugin` from [Releases](https://github.com/yancongya/QuickLook.Plugin.MotionViewer/releases)
2. Make sure QuickLook is running
3. Select the downloaded `.qlplugin` file and press Space to preview it
4. Click "Click here to install this plugin" to hand it to the official installer
5. Restart QuickLook

## Usage

1. Select a supported file in File Explorer
2. Press Space; MotionViewer opens when one of the four format detectors accepts the file
3. Use the toolbar format button to choose which formats MotionViewer takes over

| Action | How |
| --- | --- |
| Play / Pause | `Space` or the play button |
| Step one frame | `←` / `→` or the previous/next frame buttons |
| Seek | Click or drag the progress bar |
| Info & Performance panel | `L` or the Info button |
| File Structure panel | `F` or the Structure button |
| Format options | The Options button in the control bar |
| Zoom | `Ctrl` + mouse wheel |
| Pan / reset view | Drag the canvas / double-click the canvas |
| Save current frame | The Save PNG button (written beside the source file) |
| Copy current frame | `Ctrl+C` (copies the captured frame as a file to the clipboard) |
| Background selector | Short click cycles default/checker/white/black; hold for ~450 ms or right-click opens the palette |
| Volume / mute | Volume slider, mouse wheel, or mute button |

## Notes and caveats

- **Routing boundaries**: PAG requires a `.pag` extension and PAG header; SVGA accepts `.svga`; Alpha Video checks `.mp4` / `.mov` / `.m4v` and falls back to QuickLook's VideoViewer for ordinary or uncertain videos; Galacean Effects checks `.json` scenes and `.zip` Export Web packages
- **Priority and fallback**: MotionViewer runs at priority 101 and is tried before the standalone viewers. Turning a format off in the menu lets the host continue matching; the menu always keeps at least one format enabled
- **Settings storage**: format switches are stored in `MotionViewer.formats` under QuickLook's local data folder; menu changes apply immediately and external edits are picked up within five seconds
- **Runtime dependency**: the panel requires the WebView2 Runtime and WebGL; performance depends on the local GPU and WebView2 build
- **PNG export**: the current frame is saved beside the source file, so that directory must be writable
- **Galacean Effects packaging**: editor "Publish" scene JSON with its sibling `images/`, `downgrade/`, `media/`, and `bins/` folders, or an Export Web ZIP package, are supported
- **Alpha Video scope**: transparent video detection prefers VAP metadata and falls back to pixel probing; it does not promise every ordinary video will be detected as transparent
- **System language**: the interface follows the system language (Chinese/English)

## Requirements

- Windows 10/11
- [QuickLook](https://github.com/QL-Win/QuickLook) 4.x
- [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

## Build from source

```powershell
git clone https://github.com/yancongya/QuickLook.Plugin.MotionViewer.git
cd QuickLook.Plugin.MotionViewer
dotnet build -c Release
powershell -ExecutionPolicy Bypass -File Scripts/build.ps1 -SkipVersion
```

The package is `QuickLook.Plugin.MotionViewer.qlplugin`. Run `Scripts/test-menu.ps1` (Windows PowerShell `-STA`) for the merged-player interaction test and `Scripts/capture-screenshots.ps1 -Check` to verify README image assets. `Scripts/test-host.ps1` runs a QuickLook named-pipe smoke test against a running host.

## Project structure

```
├── MotionViewer.Core/Shared/       # Shared WPF shell and WebView2 player UI
├── pagviewer/                      # PAG format module and libpag Web runtime
├── SvgaViewer/                     # SVGA format module and SVGAPlayer runtime
├── alphavideoviewer/               # Alpha Video format module and compositor
├── galaceaneffectsviewer/          # Galacean Effects module and runtime
├── Plugin.cs                       # IViewer entry (Priority 101; four-format router)
├── Scripts/                        # Build, tests, screenshots and release helpers
├── docs/assets/                    # README screenshots and logo assets
├── Translations.config / */Translations.config
└── LICENSE
```

## Feedback

Please open an [issue](https://github.com/yancongya/QuickLook.Plugin.MotionViewer/issues) — Chinese or English is welcome.

## Changelog

See [CHANGELOG.md](CHANGELOG.md)

## Credits & License

- [QuickLook](https://github.com/QL-Win/QuickLook) by QL-Win
- [libpag](https://github.com/Tencent/libpag) by Tencent
- [SVGAPlayer-Web](https://github.com/yyued/SVGAPlayer-Web) and [JSZip](https://github.com/Stuk/jszip)
- [ByteDance AlphaPlayer](https://github.com/bytedance/AlphaPlayer), [Tencent VAP](https://github.com/Tencent/vap), and [YYEVA](https://github.com/yylive/YYEVA) — Alpha Video format references
- [Galacean Effects](https://github.com/galacean/effects-runtime) by Galacean / Ant Group
- License: [GPL-3.0](LICENSE)