using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Web.Script.Serialization;

namespace QuickLook.Plugin.GalaceanEffectsViewer
{
    internal static class GalaceanSceneDetector
    {
        private const long MaxJsonBytes = 64L * 1024 * 1024;

        // QuickLook calls CanHandle in priority order on one thread. Never share an
        // affirmative match or an IO failure. Change the slot version if rules change.
        private static readonly LocalDataStoreSlot MissSlot = System.Threading.Thread.GetNamedDataSlot(
            "QuickLook.MotionViewer.Galacean.Miss.v1");

        internal static bool Matches(string path)
        {
            try
            {
                var file = new FileInfo(path);
                if (!file.Exists) return false;
                long size = file.Length;
                var modified = file.LastWriteTimeUtc;
#if !MOTION_BUNDLE
                var miss = System.Threading.Thread.GetData(MissSlot) as Tuple<string, long, DateTime, long>;
                System.Threading.Thread.SetData(MissSlot, null);
                if (miss != null && miss.Item1 == path && miss.Item2 == size && miss.Item3 == modified &&
                    System.Diagnostics.Stopwatch.GetTimestamp() - miss.Item4 < System.Diagnostics.Stopwatch.Frequency)
                {
                    MotionCore.MotionTrace.Mark("reuse");
                    return false;
                }
#else
                System.Threading.Thread.SetData(MissSlot, null);
#endif
                MotionCore.MotionTrace.Mark("scan");
                bool found;
                bool complete = true;
                if (path.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
                    found = size >= 20 && size <= MaxJsonBytes && IsGalaceanJsonText(File.ReadAllText(path));
                else if (path.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
                {
                    using (var zip = ZipFile.OpenRead(path))
                        found = FindEntry(zip, out _, out complete);
                }
                else return false;
#if MOTION_BUNDLE
                if (!found && complete)
                {
                    file.Refresh();
                    if (file.Exists && size == file.Length && modified == file.LastWriteTimeUtc)
                        System.Threading.Thread.SetData(MissSlot, Tuple.Create(path, size, modified,
                            System.Diagnostics.Stopwatch.GetTimestamp()));
                }
#endif
                return found;
            }
            catch (IOException) { return false; }
            catch (UnauthorizedAccessException) { return false; }
            catch (InvalidDataException) { return false; }
            catch (ArgumentException) { return false; }
            catch (NotSupportedException) { return false; }
        }

        public static bool IsGalaceanJsonFile(string path)
        {
            try
            {
                if (string.IsNullOrEmpty(path) || !File.Exists(path)) return false;
                var fi = new FileInfo(path);
                if (fi.Length < 20 || fi.Length > MaxJsonBytes) return false;
                return IsGalaceanJsonText(File.ReadAllText(path));
            }
            catch
            {
                return false;
            }
        }

        public static bool IsGalaceanJsonText(string text)
        {
            if (string.IsNullOrEmpty(text) || text.Length < 20) return false;
            if (text.IndexOf("\"playerVersion\"", StringComparison.Ordinal) < 0) return false;
            if (text.IndexOf("\"compositions\"", StringComparison.Ordinal) < 0) return false;

            try
            {
                var serializer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                var obj = serializer.DeserializeObject(text) as Dictionary<string, object>;
                return obj != null && obj.ContainsKey("playerVersion") && obj.ContainsKey("compositions");
            }
            catch
            {
                return false;
            }
        }

        public static bool TryFindGalaceanEntry(ZipArchive archive, out string entryName)
            => FindEntry(archive, out entryName, out _);

        private static bool FindEntry(ZipArchive archive, out string entryName, out bool complete)
        {
            complete = true;
            entryName = null;
            if (archive == null) return false;

            var candidates = archive.Entries
                .Where(e => !string.IsNullOrEmpty(e.Name) &&
                            e.Name.EndsWith(".json", StringComparison.OrdinalIgnoreCase) &&
                            !e.FullName.Replace('\\', '/').StartsWith("__MACOSX/", StringComparison.OrdinalIgnoreCase) &&
                            (e.Length < 0 || e.Length <= MaxJsonBytes))
                .OrderBy(e => e.FullName.Replace('\\', '/').Count(ch => ch == '/'))
                .ThenBy(e => e.FullName, StringComparer.OrdinalIgnoreCase);

            foreach (var entry in candidates)
            {
                try
                {
                    using (var stream = entry.Open())
                    using (var reader = new StreamReader(stream))
                    {
                        var text = reader.ReadToEnd();
                        if (IsGalaceanJsonText(text))
                        {
                            entryName = entry.FullName.Replace('\\', '/');
                            return true;
                        }
                    }
                }
                catch
                {
                    complete = false; // Unreadable entry. Continue but do not publish a negative.
                }
            }

            return false;
        }

        public static bool ZipContainsGalaceanScene(string path, out string entryName)
        {
            entryName = null;
            try
            {
                using (var archive = ZipFile.OpenRead(path))
                {
                    return TryFindGalaceanEntry(archive, out entryName);
                }
            }
            catch
            {
                return false;
            }
        }
    }
}
