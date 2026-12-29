using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using QuickLook.Common.Plugin;

namespace QuickLook.Plugin.GalaceanEffectsViewer
{
    internal sealed class GalaceanViewerPanel : MotionCore.MotionShell
    {
#if MOTION_BUNDLE
        private const string PlayerFile = "galacean-player.html";
#else
        private const string PlayerFile = "player.html";
#endif
        private const string VirtualOrigin = "https://galacean.local/";
        private const string AppPrefix = "app/";
        private const string ScenePrefix = "scene/";

        private readonly JavaScriptSerializer _serializer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };

        private string _sceneDirectory;
        private string _sceneFileName;
        private string _sceneUrl;
        private string _sourceType = "json";
        private long _sceneFileSize;
        private string _zipSceneDirPrefix = "";
        private ZipArchive _zipArchive;
        private Dictionary<string, ZipArchiveEntry> _zipEntries;

        public GalaceanViewerPanel() : base(PlayerFile, "GalaceanEffectsViewer") { }

        private bool PrepareSceneSource()
        {
            if (string.IsNullOrEmpty(FilePath) || !File.Exists(FilePath))
            {
                ShowError("Scene file not found.");
                return false;
            }

            try
            {
                _sceneFileSize = new FileInfo(FilePath).Length;

                if (FilePath.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
                {
                    _sourceType = "zip";
                    _zipArchive = ZipFile.OpenRead(FilePath);

                    string entryName;
                    if (!GalaceanSceneDetector.TryFindGalaceanEntry(_zipArchive, out entryName))
                    {
                        ShowError("No Galacean Effects JSON found in this ZIP.");
                        return false;
                    }

                    var normalized = entryName.Replace('\\', '/');
                    var slashIndex = normalized.LastIndexOf('/');
                    _zipSceneDirPrefix = slashIndex >= 0 ? normalized.Substring(0, slashIndex + 1) : "";
                    _sceneFileName = slashIndex >= 0 ? normalized.Substring(slashIndex + 1) : normalized;

                    _zipEntries = new Dictionary<string, ZipArchiveEntry>(StringComparer.OrdinalIgnoreCase);
                    foreach (var entry in _zipArchive.Entries)
                    {
                        var name = entry.FullName.Replace('\\', '/');
                        if (!name.StartsWith(_zipSceneDirPrefix, StringComparison.OrdinalIgnoreCase)) continue;
                        var rel = name.Substring(_zipSceneDirPrefix.Length);
                        if (string.IsNullOrEmpty(rel) || rel.EndsWith("/", StringComparison.Ordinal)) continue;
                        if (!_zipEntries.ContainsKey(rel)) _zipEntries.Add(rel, entry);
                    }
                }
                else
                {
                    _sourceType = "json";
                    _sceneDirectory = Path.GetDirectoryName(FilePath);
                    _sceneFileName = Path.GetFileName(FilePath);
                    if (string.IsNullOrEmpty(_sceneDirectory) || string.IsNullOrEmpty(_sceneFileName))
                    {
                        ShowError("Invalid scene path.");
                        return false;
                    }
                }

                _sceneUrl = VirtualOrigin + ScenePrefix + Uri.EscapeDataString(_sceneFileName);
                return true;
            }
            catch (Exception ex)
            {
                ShowError($"Failed to open scene: {ex.Message}");
                return false;
            }
        }

        protected override bool PrepareSource() => PrepareSceneSource();

        protected override void Navigate(string htmlPath)
        {
            _webView.CoreWebView2.AddWebResourceRequestedFilter(
                VirtualOrigin + "*",
                CoreWebView2WebResourceContext.All);
            _webView.CoreWebView2.WebResourceRequested += OnWebResourceRequested;

            _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;

            OpenPlayer(VirtualOrigin + AppPrefix + PlayerFile);
        }

        protected override void OnNavigationStarting(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (string.IsNullOrEmpty(e.Uri) ||
                e.Uri.StartsWith(VirtualOrigin, StringComparison.OrdinalIgnoreCase) ||
                e.Uri.StartsWith("about:", StringComparison.OrdinalIgnoreCase) ||
                e.Uri.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
                return;

            e.Cancel = true;
        }

        private void OnWebResourceRequested(object sender, CoreWebView2WebResourceRequestedEventArgs e)
        {
            try
            {
                var uri = new Uri(e.Request.Uri);
                if (!string.Equals(uri.Host, "galacean.local", StringComparison.OrdinalIgnoreCase))
                {
                    ReturnNotFound(e);
                    return;
                }

                var path = Uri.UnescapeDataString(uri.AbsolutePath).TrimStart('/');

                if (path.StartsWith(AppPrefix, StringComparison.OrdinalIgnoreCase))
                {
                    ServeAppFile(path.Substring(AppPrefix.Length), e);
                    return;
                }

                if (path.StartsWith(ScenePrefix, StringComparison.OrdinalIgnoreCase))
                {
                    ServeSceneFile(path.Substring(ScenePrefix.Length), e);
                    return;
                }

                ReturnNotFound(e);
            }
            catch (Exception)
            {
                try
                {
                    e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(
                        null, 500, "Internal Server Error", "");
                }
                catch
                {
                    // 忽略
                }
            }
        }

        private void ServeAppFile(string relativePath, CoreWebView2WebResourceRequestedEventArgs e)
        {
            if (string.IsNullOrEmpty(relativePath))
            {
                ReturnNotFound(e);
                return;
            }

            var root = Path.GetFullPath(_webAssetsDir).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar)
                       + Path.DirectorySeparatorChar;
            var target = Path.GetFullPath(Path.Combine(_webAssetsDir, relativePath.Replace('/', Path.DirectorySeparatorChar)));
            if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(target))
            {
                ReturnNotFound(e);
                return;
            }

            ReturnBytes(e, File.ReadAllBytes(target), GetMimeType(target));
        }

        private void ServeSceneFile(string relativePath, CoreWebView2WebResourceRequestedEventArgs e)
        {
            if (string.IsNullOrEmpty(relativePath))
            {
                ReturnNotFound(e);
                return;
            }

            if (string.Equals(_sourceType, "zip", StringComparison.OrdinalIgnoreCase))
            {
                if (_zipEntries == null)
                {
                    ReturnNotFound(e);
                    return;
                }

                var key = relativePath.TrimStart('/').Replace('\\', '/');
                ZipArchiveEntry entry;
                if (!_zipEntries.TryGetValue(key, out entry))
                {
                    ReturnNotFound(e);
                    return;
                }

                using (var source = entry.Open())
                using (var memory = new MemoryStream())
                {
                    source.CopyTo(memory);
                    ReturnBytes(e, memory.ToArray(), GetMimeType(key));
                }
                return;
            }

            if (string.IsNullOrEmpty(_sceneDirectory))
            {
                ReturnNotFound(e);
                return;
            }

            var root = Path.GetFullPath(_sceneDirectory).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar)
                       + Path.DirectorySeparatorChar;
            var target = Path.GetFullPath(Path.Combine(
                _sceneDirectory,
                relativePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar)));

            if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(target))
            {
                ReturnNotFound(e);
                return;
            }

            ReturnBytes(e, File.ReadAllBytes(target), GetMimeType(target));
        }

        private void ReturnBytes(CoreWebView2WebResourceRequestedEventArgs e, byte[] bytes, string mime)
        {
            var headers = $"Content-Type: {mime}\r\nContent-Length: {bytes.Length}\r\nCache-Control: no-cache\r\nAccess-Control-Allow-Origin: *";
            var stream = new MemoryStream(bytes, false);
            e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(stream, 200, "OK", headers);
        }

        private void ReturnNotFound(CoreWebView2WebResourceRequestedEventArgs e)
        {
            e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(
                null, 404, "Not Found", "Content-Type: text/plain; charset=utf-8");
        }

        private static string GetMimeType(string path)
        {
            var ext = (Path.GetExtension(path) ?? "").ToLowerInvariant();
            switch (ext)
            {
                case ".html":
                case ".htm": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".webp": return "image/webp";
                case ".gif": return "image/gif";
                case ".svg": return "image/svg+xml";
                case ".ktx2": return "image/ktx2";
                case ".glb": return "model/gltf-binary";
                case ".gltf": return "model/gltf+json";
                case ".bin": return "application/octet-stream";
                case ".mp3": return "audio/mpeg";
                case ".wav": return "audio/wav";
                case ".ogg": return "audio/ogg";
                case ".mp4": return "video/mp4";
                case ".webm": return "video/webm";
                case ".ttf": return "font/ttf";
                case ".otf": return "font/otf";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                default: return "application/octet-stream";
            }
        }

        protected override async Task PlayerReady()
        {
            LoadingPanel.Visibility = Visibility.Collapsed;
            await ApplyHostSettings();
            if (_webView != null) await SendLoadFile();
        }

        // The scene player displays its own detailed error.
        protected override void PlayerError(string message) => LoadingPanel.Visibility = Visibility.Collapsed;

        private async Task ApplyHostSettings()
        {
            string bg, elevated, fg, muted, accent, border, controlBg, checkerBg, checkerLine;
            if (_theme == Themes.Light)
            {
                bg = "#ffffff";
                elevated = "#f3f3f3";
                fg = "#1a1a1a";
                muted = "#666666";
                accent = "#333333";
                border = "rgba(0,0,0,0.12)";
                controlBg = "rgba(255,255,255,0.94)";
                checkerBg = "#ffffff";
                checkerLine = "#e0e0e0";
            }
            else
            {
                bg = "#202020";
                elevated = "#202020";
                fg = "#cccccc";
                muted = "#888888";
                accent = "#e0e0e0";
                border = "rgba(255,255,255,0.12)";
                controlBg = "rgba(30,30,30,0.92)";
                checkerBg = "#2a2a2a";
                checkerLine = "#333333";
            }

            var isEn = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "zh";
            var settings = new Dictionary<string, object>
            {
                { "lang", isEn ? "en" : "zh" },
                { "translations", LoadTranslations() },
                {
                    "theme", new Dictionary<string, object>
                    {
                        { "bg", bg },
                        { "elevated", elevated },
                        { "fg", fg },
                        { "muted", muted },
                        { "accent", accent },
                        { "border", border },
                        { "controlBg", controlBg },
                        { "checkerBg", checkerBg },
                        { "checkerLine", checkerLine }
                    }
                }
            };

            var json = _serializer.Serialize(settings);
            await _webView.CoreWebView2.ExecuteScriptAsync(
                "window.applyHost && window.applyHost(" + json + ");");
        }

        private async Task SendLoadFile()
        {
            if (string.IsNullOrEmpty(FilePath) || !File.Exists(FilePath))
            {
                ShowError("Scene file not found.");
                return;
            }

            if (string.IsNullOrEmpty(_sceneUrl))
            {
                ShowError("Scene URL is not ready.");
                return;
            }

            try
            {
                var msg = new Dictionary<string, object>
                {
                    { "type", "loadFile" },
                    { "sceneUrl", _sceneUrl },
                    { "fileName", Path.GetFileName(FilePath) },
                    { "fileSize", _sceneFileSize },
                    { "sourceType", _sourceType }
                };

                var json = _serializer.Serialize(msg);
                await _webView.CoreWebView2.ExecuteScriptAsync(
                    "window.postMessage(" + json + ", '*');");
            }
            catch (Exception ex)
            {
                ShowError($"Failed to load file: {ex.Message}");
            }
        }

        protected override void ReleaseSource()
        {
            if (_webView.CoreWebView2 != null)
                _webView.CoreWebView2.WebResourceRequested -= OnWebResourceRequested;
            _zipArchive?.Dispose();
            _zipArchive = null;
            _zipEntries = null;
        }
    }
}
