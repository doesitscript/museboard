using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Newtonsoft.Json;

using UnityEngine;

namespace Interaxon.Libmuse
{
    public class MuseInfo {
        public string name;
        public string bluetoothMac;
        public double rssi;
    }

    [Serializable]
    public class Muse
    {
        public string name;
        public string bluetoothMac;
        public double rssi;

        private static readonly object listenerLock = new object();
        private static readonly ApiCallback onConnectionChanged = OnConnectionChanged;
        private static readonly ApiCallback onArtifactReceived = OnArtifactReceived;
        private static readonly ApiCallback onDataReceived = OnDataReceived;
        private static readonly ApiCallback onReceiveError = OnReceiveError;
        private readonly HashSet<IMuseDataListener> artifactListeners;
        private readonly HashSet<IMuseConnectionListener> connectionListeners;
        private readonly HashSet<IMuseErrorListener> errorListeners;
        private readonly Dictionary<MuseDataPacketType, HashSet<IMuseDataListener>> dataListeners;
        private static Muse instance = null;

        public static Muse GetInstance(MuseInfo info)
        {
            if (instance != null && instance.bluetoothMac != info.bluetoothMac) {
                instance.UnregisterAllListeners();
                instance = null;
            }
            if (instance == null) {
                instance = new Muse(info);
            }
            
            return instance;
        }

        private Muse(MuseInfo info)
        {
            this.name = info.name;
            this.bluetoothMac = info.bluetoothMac;
            this.rssi = info.rssi;
            this.connectionListeners = new HashSet<IMuseConnectionListener>();
            this.artifactListeners = new HashSet<IMuseDataListener>();
            this.errorListeners = new HashSet<IMuseErrorListener>();
            this.dataListeners = new Dictionary<MuseDataPacketType, HashSet<IMuseDataListener>>();
        }

        ~Muse()
        {
            if (this.connectionListeners.Count > 0 || this.dataListeners.Count > 0 || this.artifactListeners.Count > 0)
            {
                Debug.Log($"{this.name} destroyed.");
                UnregisterAllListeners();
            }
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnReceiveError(string json)
        {
            var packet = MuseError.FromJson(json);
            await Task.Run(() =>
            {
                if (packet.bluetoothMac == instance.bluetoothMac)
                {
                    lock (listenerLock)
                    {
                        foreach (var l in instance.errorListeners)
                        {
                            l.ReceiveError(packet, instance);
                        }
                    }
                }
            });
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnConnectionChanged(string json)
        {
            var packet = MuseConnectionPacket.FromJson(json);
            await Task.Run(() =>
            {
                if (packet.bluetoothMac == instance.bluetoothMac)
                {
                    lock (listenerLock)
                    {
                        foreach (var l in instance.connectionListeners)
                        {
                            l.ReceiveMuseConnectionPacket(packet, instance);
                        }
                    }
                }
            });
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnDataReceived(string json)
        {
            var packet = MuseDataPacket.FromJson(json);
            await Task.Run(() =>
            {
                lock (listenerLock)
                {
                    if (packet.bluetoothMac == instance.bluetoothMac && instance.dataListeners.ContainsKey(packet.packetType))
                    {
                        foreach (var l in instance.dataListeners[packet.packetType])
                        {
                            l.ReceiveMuseDataPacket(packet, instance);
                        }
                    }
                }
            });
        }

        [AOT.MonoPInvokeCallback(typeof(ApiCallback))]
        private static async void OnArtifactReceived(string json)
        {
            var packet = MuseArtifactPacket.FromJson(json);
            await Task.Run(() =>
            {
                if (packet.bluetoothMac == instance.bluetoothMac)
                {
                    lock (listenerLock)
                    {
                        foreach (var l in instance.artifactListeners)
                        {
                            l.ReceiveMuseArtifactPacket(packet, instance);
                        }
                    }
                }
            });
        }

        public void RegisterConnectionListener(IMuseConnectionListener listener)
        {
            lock (listenerLock)
            {
                if (this.connectionListeners.Count == 0)
                {
                    Native.RegisterConnectionListener(this.bluetoothMac, onConnectionChanged);
                }
                this.connectionListeners.Add(listener);
            }
        }

        public void UnregisterConnectionListener(IMuseConnectionListener listener)
        {
            lock (listenerLock)
            {
                this.connectionListeners.Remove(listener);
                if (this.connectionListeners.Count == 0)
                {
                    Native.UnregisterConnectionListener(this.bluetoothMac, onConnectionChanged);
                }
            }
        }

        public void RegisterDataListener(IMuseDataListener listener, MuseDataPacketType type)
        {
            lock (listenerLock)
            {
                if (type == MuseDataPacketType.ARTIFACTS)
                {
                    if (this.artifactListeners.Count == 0)
                    {
                        Native.RegisterDataListener(this.bluetoothMac, onArtifactReceived, type);
                    }
                    this.artifactListeners.Add(listener);
                }
                else
                {
                    if (!this.dataListeners.ContainsKey(type))
                    {
                        this.dataListeners.Add(type, new HashSet<IMuseDataListener>());
                        Native.RegisterDataListener(this.bluetoothMac, onDataReceived, type);
                    }
                    this.dataListeners[type].Add(listener);
                }
            }
        }

        public void UnregisterDataListener(IMuseDataListener listener, MuseDataPacketType type)
        {
            lock (listenerLock)
            {
                if (type == MuseDataPacketType.ARTIFACTS)
                {
                    this.artifactListeners.Remove(listener);
                    if (this.artifactListeners.Count == 0)
                    {
                        Native.UnregisterDataListener(this.bluetoothMac, onArtifactReceived, type);
                    }
                }
                else if (this.dataListeners.ContainsKey(type))
                {
                    this.dataListeners[type].Remove(listener);
                    if (this.dataListeners[type].Count == 0)
                    {
                        Native.UnregisterDataListener(this.bluetoothMac, onDataReceived, type);
                        this.dataListeners.Remove(type);
                    }
                }
            }
        }

        public void RegisterErrorListener(IMuseErrorListener listener)
        {
            lock (listenerLock)
            {
                if (this.errorListeners.Count == 0)
                {
                    Native.RegisterErrorListener(this.bluetoothMac, onReceiveError);
                }
                this.errorListeners.Add(listener);
            }
        }

        public void UnregisterErrorListener(IMuseErrorListener listener)
        {
            lock (listenerLock)
            {
                this.errorListeners.Remove(listener);
                if (this.errorListeners.Count == 0)
                {
                    Native.UnregisterErrorListener(this.bluetoothMac, onReceiveError);
                }
            }
        }

        public void UnregisterAllListeners()
        {
            lock (listenerLock)
            {
                Native.UnregisterAllListeners(this.bluetoothMac);
                this.connectionListeners.Clear();
                this.artifactListeners.Clear();
                this.dataListeners.Clear();
            }
        }

        public void SetPreset(MusePreset preset)
        {
            Native.SetPreset(this.bluetoothMac, preset);
        }

        public void EnableDataTransmission(bool enable)
        {
            Native.EnableDataTransmission(this.bluetoothMac, enable);
        }

        public void SetNotchFrequency(NotchFrequency frequency)
        {
            Native.SetNotchFrequency(this.bluetoothMac, frequency);
        }

        public void EnableException(bool enable)
        {
            Native.EnableException(this.bluetoothMac, enable);
        }

        public void Execute()
        {
            Native.Execute(this.bluetoothMac);
        }

        public void Connect()
        {
            Native.Connect(this.bluetoothMac);
        }

        public void Disconnect()
        {
            Native.Disconnect(this.bluetoothMac);
        }

        public void RunAsynchronously()
        {
            Native.RunAsynchronously(this.bluetoothMac);
        }

        public void SetNumConnectTries(int numTries)
        {
            Native.SetNumConnectTries(this.bluetoothMac, numTries);
        }

        public MuseConfiguration GetMuseConfiguration()
        {
            var json = Native.GetMuseConfiguration(this.bluetoothMac);
            return MuseConfiguration.FromJson(json);
        }

        public MuseVersion GetMuseVersion()
        {
            var json = Native.GetMuseVersion(this.bluetoothMac);
            return MuseVersion.FromJson(json);
        }

        public ConnectionState GetConnectionState()
        {
            return Native.GetConnectionState(this.bluetoothMac);
        }

        public double GetRssi()
        {
            return Native.GetRssi(this.bluetoothMac);
        }

        public string GetMacAddress()
        {
            return this.bluetoothMac;
        }

        public string GetName()
        {
            return this.name;
        }

        public double GetLastDiscoveredTime()
        {
            return Native.GetLastDiscoveredTime(this.bluetoothMac);
        }

        public MuseModel GetModel()
        {
            var json = Native.GetModel(this.bluetoothMac);
            return JsonConvert.DeserializeObject<MuseModel>(json);
        }

        public bool IsPaired()
        {
            return Native.IsPaired(this.bluetoothMac);
        }

        public bool IsLowEnergy()
        {
            return Native.IsLowEnergy(this.bluetoothMac);
        }

        public bool IsConnectable()
        {
            return Native.IsConnectable(this.bluetoothMac);
        }
    }
}
