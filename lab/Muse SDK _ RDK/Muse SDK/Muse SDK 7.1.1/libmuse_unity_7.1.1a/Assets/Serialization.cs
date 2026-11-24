using System;
using System.Collections.Generic;
using Newtonsoft.Json;
 
using UnityEngine;

namespace Interaxon.Libmuse
{
    [Serializable]
    public class LogPacket
    {
        public static LogPacket FromJson(string json)
        {
            return JsonConvert.DeserializeObject<LogPacket>(json);
        }

        public Severity severity;
        public bool raw;
        public string tag;
        public double timestamp;
        public string message;
    }

    [Serializable]
    public class ArtifactPacket
    {
        public static ArtifactPacket FromJson(string json)
        {
            return JsonConvert.DeserializeObject<ArtifactPacket>(json);
        }

        public bool headbandOn;
        public bool blink;
        public bool jawClench;
        public long timestamp;
        public string bluetoothMac;
    }

    [Serializable]
    public class MuseConnectionPacket
    {
        public static MuseConnectionPacket FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseConnectionPacket>(json);
        }

        public ConnectionState currentConnectionState;
        public ConnectionState previousConnectionState;
        public string bluetoothMac;
    }

    [Serializable]
    public class MuseDataPacket
    {
        public static MuseDataPacket FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseDataPacket>(json);
        }

        public MuseDataPacketType packetType;
        public long timestamp;
        public List<double?> values;
        public long valuesSize;
        public string bluetoothMac;
    }

    [Serializable]
    public class MuseArtifactPacket
    {
        public static MuseArtifactPacket FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseArtifactPacket>(json);
        }

        public bool headbandOn;
        public bool blink;
        public bool jawClench;
        public long timestamp;
        public string bluetoothMac;
    }

    [Serializable]
    public class MuseConfiguration
    {
        public static MuseConfiguration FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseConfiguration>(json);
        }

        public MusePreset preset;
        public string headbandName;
        public string microcontrollerId;
        public int eegChannelCount;
        public int afeGain;
        public int downsampleRate;
        public int seroutMode;
        public int outputFrequency;
        public int adcFrequency;
        public bool notchFilterEnabled;
        public NotchFrequency notchFilter;
        public int accelerometerSampleFrequency;
        public bool batteryDataEnabled;
        public bool drlRefEnabled;
        public double batteryPercentRemaining;
        public string bluetoothMac;
        public string serialNumber;
        public MuseModel model;
    }

    [Serializable]
    public class MuseVersion
    {
        public static MuseVersion FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseVersion>(json);
        }

        public string runningState;
        public string hardwareVersion;
        public string bspVersion;
        public string firmwareVersion;
        public string bootloaderVersion;
        public string firmwareBuildNumber;
        public string firmwareType;
        public int protocolVersion;
    }

    [Serializable]
    public class MuseError
    {
        public static MuseError FromJson(string json)
        {
            return JsonConvert.DeserializeObject<MuseError>(json);
        }

        public ErrorType type;
        public int code;
        public string info;
        public string bluetoothMac;
    }

    public static class JsonHelper
    {
        public static List<T> GetList<T>(string json)
        {
            var value = "{\"Items\":" + json + "}";
            return JsonConvert.DeserializeObject<ListOf<T>>(value).Items;
        }

        [Serializable]
        private class ListOf<T>
        {
#pragma warning disable CS0649
            public List<T> Items;
        }
    }
}
