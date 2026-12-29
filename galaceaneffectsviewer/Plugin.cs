using System;
using System.IO;
using System.Windows;
using QuickLook.Common.Plugin;

namespace QuickLook.Plugin.GalaceanEffectsViewer
{
    internal sealed class Format : MotionCore.IFormat
    {
        public bool SupportsPath(string path) =>
            path.EndsWith(".json", StringComparison.OrdinalIgnoreCase) ||
            path.EndsWith(".zip", StringComparison.OrdinalIgnoreCase);

        public bool CanHandle(string path)
        {
            return GalaceanSceneDetector.Matches(path);
        }

        public string TitleSuffix => " · Galacean Effects";
        public MotionCore.MotionShell Create(string path)
        {
            var panel = new GalaceanViewerPanel();
            return panel;
        }
    }

#if !MOTION_BUNDLE
    public sealed class Plugin : MotionCore.Viewer
    {
        private static readonly Format Module = new Format();
        public Plugin() : base(800, 600) { }
        public override int Priority => 20;
        internal override MotionCore.IFormat Candidate(string path) => Module.SupportsPath(path) ? Module : null;
    }
#endif
}
