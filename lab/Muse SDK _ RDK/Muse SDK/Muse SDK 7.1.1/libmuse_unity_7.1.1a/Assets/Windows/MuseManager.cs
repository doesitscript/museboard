using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Interaxon.Libmuse
{
    public class MuseManager
    {
        private const string MinApiVersion = "1.0";
        private const string MaxApiVersion = "1.0";
        private static readonly ApiCallback onMuseListChanged = OnMuseListChanged;
        private static readonly ApiCallback onReceiveLog = OnReceiveLog;
        private IMuseListener museListener;
        private ILogListener logListener;
        private static MuseManager instance = GetInstance();

        public static MuseManager GetInstance()
        {
            if (instance == null)
            {
                instance = new MuseManager();
            }
            return instance;
        }

        private MuseManager()
        {
            var version = Native.ApiVersion();
            var actual = Version.Parse(version);
            var min = Version.Parse(MinApiVersion);
            var max = Version.Parse(MaxApiVersion);
            if (actual < min || actual > max)
            {
                throw new ApiException($"Unsupported API version: {version}");
            }
            Native.Initialize();
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnMuseListChanged(string _)
        {
            await Task.Run(() =>
            {
                GetInstance().museListener?.MuseListChanged();
            });
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnReceiveLog(string json)
        {
            await Task.Run(() =>
            {
                GetInstance().logListener?.ReceiveLog(LogPacket.FromJson(json));
            });
        }

        public List<MuseInfo> GetMuses()
        {
            var json = Native.GetMuses();
            return JsonHelper.GetList<MuseInfo>(json);
        }

        public string GetMusesJson()
        {
            return Native.GetMuses();
        }

        public void StartListening()
        {
            Native.StartListening();
        }

        public void StopListening()
        {
            Native.StopListening();
        }

        public void SetMuseListener(IMuseListener listener)
        {
            this.museListener = listener;
            Native.SetMuseListener(listener == null ? null : onMuseListChanged);
        }

        public void SetLogListener(ILogListener listener)
        {
            this.logListener = listener;
            Native.SetLogListener(listener is null ? null : onReceiveLog);
        }

        public void RemoveFromListAfter(long seconds)
        {
            Native.RemoveFromListAfter(seconds);
        }
    }
}
