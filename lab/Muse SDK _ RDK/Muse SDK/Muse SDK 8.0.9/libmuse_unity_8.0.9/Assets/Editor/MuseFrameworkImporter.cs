#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

// Muse.framework ships as a *static* library wrapped in a .framework bundle.
// If it gets embedded into the app, on-device code-signature verification
// fails with MIInstallerErrorDomain code 13 / 0xe8008001. This postprocessor
// forces the plugin importer to link (not embed) it, even if someone flips
// the toggle in the Inspector or a libmuse upgrade overwrites the .meta.
public class MuseFrameworkImporter : AssetPostprocessor
{
    private const string PluginPath = "Assets/Plugins/iOS/Muse.framework";

    void OnPreprocessAsset()
    {
        if (assetPath != PluginPath) return;

        var importer = assetImporter as PluginImporter;
        if (importer == null) return;

        bool dirty = false;

        if (!importer.GetCompatibleWithPlatform(BuildTarget.iOS))
        {
            importer.SetCompatibleWithPlatform(BuildTarget.iOS, true);
            dirty = true;
        }

        if (importer.GetPlatformData(BuildTarget.iOS, "AddToEmbeddedBinaries") != "false")
        {
            importer.SetPlatformData(BuildTarget.iOS, "AddToEmbeddedBinaries", "false");
            dirty = true;
        }

        if (dirty)
        {
            importer.SaveAndReimport();
            Debug.Log("[MuseFrameworkImporter] Forced Muse.framework to link-only (AddToEmbeddedBinaries=false).");
        }
    }
}
#endif
