#if UNITY_IOS && UNITY_EDITOR
using System;
using System.IO;
using UnityEditor;
using UnityEditor.Callbacks;
using UnityEditor.iOS.Xcode;
using UnityEngine;
using System.Reflection;
using System.Text.RegularExpressions;

public class ConfigureIOS
{
    [PostProcessBuild]
    public static void OnPostprocessBuild(BuildTarget buildTarget, string path)
    {
        if (buildTarget == BuildTarget.iOS)
        {
            try
            {
                var projPath = PBXProject.GetPBXProjectPath(path);
                PBXProject proj = new PBXProject();
                proj.ReadFromString(File.ReadAllText(projPath));

                var target = proj.GetUnityFrameworkTargetGuid();
                proj.AddFrameworkToProject(target, "CoreBluetooth.framework", false);
                proj.AddFrameworkToProject(target, "ExternalAccessory.framework", false);

                proj.AddBuildProperty(target, "HEADER_SEARCH_PATHS", "$(SRCROOT)/Frameworks/Plugins/iOS/Muse.framework/Headers");

                // Muse.framework is a static library packaged as a .framework.
                // It must be linked, not embedded — otherwise on-device install
                // fails code-signature verification (MIInstallerErrorDomain 13 / 0xe8008001).
                const string museFrameworkPath = "Frameworks/Plugins/iOS/Muse.framework";
                var museFileGuid = proj.FindFileGuidByProjectPath(museFrameworkPath);
                if (!string.IsNullOrEmpty(museFileGuid))
                {
                    var mainTarget = proj.GetUnityMainTargetGuid();
                    RemoveFileFromEmbedFrameworks(proj, mainTarget, museFileGuid);
                    RemoveFileFromEmbedFrameworks(proj, target, museFileGuid);
                }

                var projectContent = RemoveEmbeddedFrameworkReferences(proj.WriteToString(), "Muse.framework");
                File.WriteAllText(projPath, projectContent);

                var plistPath = path + "/Info.plist";
                var plist = new PlistDocument();
                plist.ReadFromString(File.ReadAllText(plistPath));
                plist.root.SetString("NSBluetoothAlwaysUsageDescription", "This app needs access to Bluetooth to connect to Muse devices.");
                File.WriteAllText(plistPath, plist.WriteToString());
            }
            catch (Exception ex)
            {
                Debug.Log("Error configuring iOS: " + ex.Message);
            }
        }
    }

    private static void RemoveFileFromEmbedFrameworks(PBXProject proj, string targetGuid, string fileGuid)
    {
        var method = typeof(PBXProject).GetMethod(
            "RemoveFileFromEmbedFrameworks",
            BindingFlags.Instance | BindingFlags.Public,
            null,
            new[] { typeof(string), typeof(string) },
            null);

        if (method != null)
        {
            method.Invoke(proj, new object[] { targetGuid, fileGuid });
        }
    }

    private static string RemoveEmbeddedFrameworkReferences(string projectContent, string frameworkName)
    {
        var escapedFrameworkName = Regex.Escape(frameworkName);

        projectContent = Regex.Replace(
            projectContent,
            @"^\s*[A-Fa-f0-9]+ /\* " + escapedFrameworkName + @" in Embed Frameworks \*/ = \{isa = PBXBuildFile;[\s\S]*?\};\r?\n",
            string.Empty,
            RegexOptions.Multiline);

        return Regex.Replace(
            projectContent,
            @"^\s*[A-Fa-f0-9]+ /\* " + escapedFrameworkName + @" in Embed Frameworks \*/,\r?\n",
            string.Empty,
            RegexOptions.Multiline);
    }
}

#endif
