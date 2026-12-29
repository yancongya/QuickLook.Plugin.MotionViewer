using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using MotionCore;

namespace QuickLook.Plugin.MotionViewer
{
    public sealed class Plugin : Viewer
    {
        static readonly Dictionary<string, IFormat> Modules = new Dictionary<string, IFormat>
        {
            ["PAG"] = new PagViewer.Format(),
            ["SVGA"] = new SvgaViewer.Format(),
            ["Alpha Video"] = new AlphaVideoViewer.Format(),
            ["Galacean Effects"] = new GalaceanEffectsViewer.Format()
        };
        static readonly string FileName = Path.Combine(
            Environment.GetEnvironmentVariable("MOTIONVIEWER_SETTINGS_ROOT") ??
            QuickLook.Common.Helpers.SettingHelper.LocalDataPath,
            "MotionViewer.formats");
        static readonly object Gate = new object();
        // Publish an immutable snapshot after every menu change. Poll only for external edits.
        static HashSet<string> disabled;
        static long refreshAt;
        static bool IsEnabled(string name)
        {
            lock (Gate)
            {
                long now = System.Diagnostics.Stopwatch.GetTimestamp();
                if (disabled == null || now >= refreshAt)
                {
                    disabled = ReadDisabled();
                    refreshAt = now + 5L * System.Diagnostics.Stopwatch.Frequency;
                }
                return !disabled.Contains(name);
            }
        }
        static HashSet<string> ReadDisabled()
        {
            var set = new HashSet<string>();
            try { if (File.Exists(FileName)) set.UnionWith(File.ReadAllLines(FileName).Where(Modules.ContainsKey)); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            if (set.Count == Modules.Count) set.Clear();
            return set;
        }
        public Plugin() : base(800,600) { }
        public override int Priority => 101;
        internal override IFormat Candidate(string path)
        {
            foreach (var pair in Modules)
                if (pair.Value.SupportsPath(path) && IsEnabled(pair.Key)) return pair.Value;
            return null;
        }
        internal override void Configure(MotionShell panel)
        {
            panel.GetFormats = () => Settings(null);
            panel.ChangeFormat = Settings;
        }
        static string Settings(string name)
        {
            lock (Gate)
            {
                // Settings reads reuse the same cache as CanHandle.
                if (name == null && disabled != null) return Describe(disabled, null);
                var off = ReadDisabled();
                string error = null;
                if (name != null && Modules.ContainsKey(name) && (off.Remove(name) || off.Count < Modules.Count - 1 && off.Add(name)))
                {
                    var temp = FileName + "." + Guid.NewGuid().ToString("N");
                    try
                    {
                        Directory.CreateDirectory(Path.GetDirectoryName(FileName));
                        File.WriteAllLines(temp, off);
                        if (File.Exists(FileName)) File.Replace(temp, FileName, null);
                        else File.Move(temp, FileName);
                    }
                    catch (Exception ex)
                    {
                        off = ReadDisabled();
                        error = ex.Message;
                    }
                    finally { if (File.Exists(temp)) File.Delete(temp); }
                }
                disabled = off;
                refreshAt = System.Diagnostics.Stopwatch.GetTimestamp() + 5L * System.Diagnostics.Stopwatch.Frequency;
                return Describe(off, error);
            }
        }
        static string Describe(HashSet<string> off, string error)
        {
            return new JavaScriptSerializer().Serialize(new {
                    formats = Modules.Keys.ToDictionary(k => k, k => !off.Contains(k)),
                    zh = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh",
                    error
            });
        }
    }
}

