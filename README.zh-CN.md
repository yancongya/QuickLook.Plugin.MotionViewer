# QuickLook.Plugin.MotionViewer

<p align="center">
  <img src="docs/assets/mark.svg" width="96" height="96" alt="MotionViewer logo">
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

一个 [QuickLook](https://github.com/QL-Win/QuickLook) 多格式动效预览插件，在一个 WebView2 面板里预览 **PAG**（[libpag](https://github.com/Tencent/libpag)）、**SVGA**（[SVGAPlayer-Web](https://github.com/yyued/SVGAPlayer-Web)）、**Alpha Video**（[腾讯 VAP](https://github.com/Tencent/vap) / [字节 AlphaPlayer](https://github.com/bytedance/AlphaPlayer) / [YYEVA](https://github.com/yylive/YYEVA)）和 **Galacean Effects**（[effects-runtime](https://github.com/galacean/effects-runtime)）。[在线体验 MotionViewer](https://yancongya.github.io/QuickLook.Plugin.MotionViewer/)

## 相关仓库

| 仓库 | 说明 |
| --- | --- |
| [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) | 插件系列的开发与发布规范（Agent Skill） |
| [QuickLook.Plugin.PagViewer](https://github.com/yancongya/QuickLook.Plugin.PagViewer) | PAG 动画预览插件 |
| [QuickLook.Plugin.SvgaViewer](https://github.com/yancongya/QuickLook.Plugin.SvgaViewer) | SVGA 动画预览插件 |
| [QuickLook.Plugin.AlphaVideoViewer](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer) | 透明通道视频预览插件 |
| [QuickLook.Plugin.GalaceanEffectsViewer](https://github.com/yancongya/QuickLook.Plugin.GalaceanEffectsViewer) | Galacean Effects 场景预览插件 |
| [QuickLook.Plugin.PluginManager](https://github.com/yancongya/QuickLook.Plugin.PluginManager) | QuickLook 数据目录管理面板 |
| [QuickLook](https://github.com/QL-Win/QuickLook) | QuickLook 宿主主程序 |

> 开发与发版请配合全局 [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) Agent Skill 使用：通过 `skilldo install --url https://github.com/yancongya/quicklook-plugin-ship` 安装，本地开发可用 `skilldo track-local` 指向本地仓库；本仓库不内嵌 Skill 副本。

## 功能特性

- **一个插件覆盖四种格式**：PAG（libpag WASM）、SVGA 1.x/2.x、Alpha Video（VAP/YYEVA 元数据或多帧探测 + WebGL 合成）、Galacean Effects（场景 JSON 或导出 Web ZIP，内嵌 `@galacean/effects` 2.11.2）
- **共享核心 + 独立格式模块**：公共 WPF/WebView2 外壳与交互由 `quicklook-plugin-ship` Skill 的共享核心（`core/Shared`）统一维护，格式识别与播放适配留在各独立插件；总工作区构建时自动同步核心与四个格式模块快照，无需在聚合版重复实现
- **格式接管菜单**：优先级 101，可在工具栏菜单逐项开关格式；关闭后 QuickLook 继续匹配其他插件，包括四个独立版
- **公共播放器控制**：播放/暂停、逐帧、时间轴跳转、音量/静音、循环、自动隐藏控制栏，以及各格式专属选项
- **画布与背景**：`Ctrl` + 滚轮缩放、拖动平移、双击复位；背景按钮短按循环切换，长按约 450ms 或右键打开完整色板
- **信息与性能面板**（`L`）：显示尺寸、时长、帧率、渲染压力和帧耗时曲线，可拖动缩放
- **文件结构面板**（`F`）：查看图层、资源、标记和场景节点，支持搜索与详情
- **导出**：将当前帧保存为源文件旁的 PNG；按 `Ctrl+C` 将当前帧图片复制到剪贴板
- **中英双语界面**：跟随系统语言自动切换

## 界面预览

以下图片由 `Scripts/capture-screenshots.ps1` 从真实 WPF/WebView2 面板生成（1000×700 CSS 视口，2× DPI，示例为 `galaceaneffectsviewer/Samples/find-flower.zip`）。演示视频由 `Scripts/record-demo.ps1` 生成：Windows 11 风格文件资源管理器为界面模拟，演示选中示例文件后按 Space 以居中浮层窗口打开真实预览，并在 `PAG_LOGO.pag`、`rose.svga`、`alphaplayer_heartbeats.mp4`、`find-flower.zip` 之间切换；浮层预览画面均来自真实插件面板录制，覆盖各格式的播放控制、信息、文件结构、背景切换、播放选项、格式接管菜单，以及画布滚轮缩放、拖拽平移和双击复位。

https://github.com/user-attachments/assets/028f6595-a60b-4b1c-b000-ee25d2926108

| 播放与时间轴 | 信息与性能 | 文件结构 | 播放选项 |
| --- | --- | --- | --- |
| ![播放与时间轴](docs/assets/real-playback.zh.png) | ![信息与性能](docs/assets/real-info.zh.png) | ![文件结构](docs/assets/real-structure.zh.png) | ![播放选项](docs/assets/real-options.zh.png) |

## 安装

1. 从 [Releases](https://github.com/yancongya/QuickLook.Plugin.MotionViewer/releases) 下载 `QuickLook.Plugin.MotionViewer.qlplugin`
2. 保持 QuickLook 正在运行
3. 选中下载的 `.qlplugin` 文件并按下空格预览
4. 点击“Click here to install this plugin”交给官方安装器
5. 重启 QuickLook

## 使用方法

1. 在资源管理器中选中支持的动效文件
2. 按下空格；四种格式探测器中任意一种接受该文件时，MotionViewer 会打开预览
3. 通过工具栏格式按钮选择哪些格式由 MotionViewer 接管

| 操作 | 方式 |
| --- | --- |
| 播放 / 暂停 | `Space` 或播放按钮 |
| 上一帧 / 下一帧 | `←` / `→` 或逐帧按钮 |
| 跳转进度 | 点击或拖动进度条 |
| 信息与性能面板 | `L` 或信息按钮 |
| 文件结构面板 | `F` 或结构按钮 |
| 格式选项 | 控制栏的选项按钮 |
| 缩放画布 | `Ctrl` + 鼠标滚轮 |
| 平移 / 复位画布 | 拖动画布 / 双击画布 |
| 保存当前帧 | 保存 PNG 按钮（写入源文件所在目录） |
| 复制当前帧 | `Ctrl+C`（将截取的当前帧作为文件复制到剪贴板） |
| 背景选择 | 短按在 默认/棋盘格/白/黑 间循环；长按约 450ms 或右键打开色板 |
| 音量 / 静音 | 音量滑块、滚轮或静音按钮 |

## 注意事项

- **路由边界**：仅检测 `.mp4`、`.mov`、`.m4v`，证据不足时交回 QuickLook。
- **优先级与回退**：MotionViewer 优先级为 101，会先于四个独立版尝试。菜单关闭某项格式后由宿主继续匹配；菜单始终至少保留一项开启
- **设置保存**：格式开关写入 QuickLook 本地数据目录下的 `MotionViewer.formats`；菜单内修改即时生效，外部修改最多五秒后生效
- **运行依赖**：内嵌播放器依赖 WebView2 Runtime 与 WebGL；实际性能取决于本机 GPU 和 WebView2 版本
- **PNG 导出**：当前帧保存在源文件旁边，因此该目录需要可写
- **Galacean Effects 交付**：支持编辑器“发布”的场景 JSON 及其同级 `images/`、`downgrade/`、`media/`、`bins/` 资源目录，也支持“导出 Web”的 ZIP 包
- **透明视频接管**：长按预览模式按钮，选择智能识别（默认）、仅官方元数据或宽松识别（两帧）。设置与另一版本共享，下次打开文件生效。文件名强制识别默认优先，可单独关闭。希望尽量避免误接管时，选“仅官方元数据”并关闭文件名强制识别。无配置素材、纯色或过短动画可能交回系统。支持基础合成，不包含加密素材解密或动态资源替换。
- **界面语言**：跟随系统语言自动切换中文/英文

## 系统要求

- Windows 10/11
- [QuickLook](https://github.com/QL-Win/QuickLook) 4.x
- [WebView2 Runtime](https://developer.microsoft.com/zh-cn/microsoft-edge/webview2/)

## 从源码构建

```powershell
git clone https://github.com/yancongya/QuickLook.Plugin.MotionViewer.git
cd QuickLook.Plugin.MotionViewer
dotnet build -c Release
powershell -ExecutionPolicy Bypass -File Scripts/build.ps1 -SkipVersion
```

产出 `QuickLook.Plugin.MotionViewer.qlplugin`。使用 Windows PowerShell `-STA` 运行 `Scripts/test-menu.ps1` 验证合并版交互，运行 `Scripts/capture-screenshots.ps1 -Check` 校验 README 截图素材；`Scripts/test-host.ps1` 对正在运行的 QuickLook 做命名管道冒烟测试。

## 项目结构

```
├── MotionViewer.Core/Shared/       # 共享核心同步快照：WPF 壳层与公共 WebView2 播放器 UI（请勿手改）
├── pagviewer/                      # PAG 格式模块（识别、适配器、libpag Web 运行库）
├── SvgaViewer/                     # SVGA 格式模块（识别、适配器、SVGAPlayer 运行库）
├── alphavideoviewer/               # Alpha Video 格式模块（探测、合成器与适配器）
├── galaceaneffectsviewer/          # Galacean Effects 格式模块（场景识别、适配器与运行库）
├── Plugin.cs                       # 聚合版 IViewer 入口（Priority 101；四格式路由与接管菜单）
├── Scripts/                        # 构建、测试、截图与发布脚本
├── docs/assets/                    # README 截图与 Logo 资源
├── Translations.config / */Translations.config
└── LICENSE
```

### 共用核心与维护方式

MotionViewer 是四格式聚合预览插件：`Plugin.cs` 只维护四格式路由（Priority 101）、逐项接管开关和 `MotionViewer.formats` 配置，不重复实现各格式的判定与播放逻辑。

- 共享核心源码 `quicklook-plugin-ship/core/Shared`（维护在 Skill 内）：统一维护 WPF 外壳、WebView2 生命周期、消息桥接、导出、界面语言、公共播放控件、背景交互、性能采样和通用 Web 布局/交互。
- 格式模块 `pagviewer/`、`SvgaViewer/`、`alphavideoviewer/`、`galaceaneffectsviewer/`：各自维护本格式的 `CanHandle` 判定、播放适配器、专属界面和引擎运行库；独立插件与聚合版共用同一份格式模块声明（`MotionModule.targets`）。
- 总工作区构建：`scripts/build-motion.ps1` 会先运行 `sync-motion-core.py --apply`，把共享核心同步为四个独立插件的 `MotionCore/` 快照（带 `manifest.json` 校验），再运行 `sync-motion-modules.py --apply` 将共享核心和四个格式模块同步到本仓库的聚合快照后构建 MotionViewer。共享核心修复或任一格式模块更新后，总预览插件在下一次构建时会自动更新并进入聚合版，无需在聚合版再复制一份实现。
- 发布边界：本仓库内的 `MotionViewer.Core/Shared` 与四个格式目录是从总工作区同步的发布快照，请不要直接手改；独立插件仍保留各自 Priority 和独立安装包，分别发布。

## 反馈

有问题或建议请直接开 [Issue](https://github.com/yancongya/QuickLook.Plugin.MotionViewer/issues)，中文或 English 均可。

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)

## 版权与许可

- [QuickLook](https://github.com/QL-Win/QuickLook) by QL-Win
- [libpag](https://github.com/Tencent/libpag) by Tencent
- [SVGAPlayer-Web](https://github.com/yyued/SVGAPlayer-Web) 与 [JSZip](https://github.com/Stuk/jszip)
- [字节 AlphaPlayer](https://github.com/bytedance/AlphaPlayer)、[腾讯 VAP](https://github.com/Tencent/vap)、[YYEVA](https://github.com/yylive/YYEVA) —— Alpha Video 格式参考
- [Galacean Effects](https://github.com/galacean/effects-runtime) by Galacean / Ant Group
- License: [GPL-3.0](LICENSE)
