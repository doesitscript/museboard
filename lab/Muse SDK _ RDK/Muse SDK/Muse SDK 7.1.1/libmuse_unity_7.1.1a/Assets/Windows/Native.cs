using System;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;

namespace Interaxon.Libmuse
{
    internal delegate void ApiCallback(string jsonArgs);

    internal class Native
    {
        private const string LibmuseDll = "Libmuse.dll";
        private const int StringBufferDefaultLength = 512;
        private const int ErrorBufferLength = 256;
        private static int stringBufferLength = StringBufferDefaultLength;
        private static IntPtr stringBuffer = IntPtr.Zero;
        private static IntPtr errorBuffer = IntPtr.Zero;
        private static readonly object bufferLock = new object();

        static Native()
        {
            AppDomain.CurrentDomain.ProcessExit += OnProcessExit;
            stringBuffer = Marshal.AllocHGlobal(StringBufferDefaultLength);
            errorBuffer = Marshal.AllocHGlobal(ErrorBufferLength);
            Marshal.WriteByte(errorBuffer, 0);
        }

        private static void OnProcessExit(object sender, EventArgs e)
        {
            if (stringBuffer != IntPtr.Zero)
            {
                Marshal.FreeHGlobal(stringBuffer);
                stringBuffer = IntPtr.Zero;
                stringBufferLength = 0;
            }

            if (errorBuffer != IntPtr.Zero)
            {
                Marshal.FreeHGlobal(errorBuffer);
                errorBuffer = IntPtr.Zero;
            }
        }

        [DllImport(LibmuseDll)]
        private static extern int IxApiVersion(IntPtr version, int versionLen, IntPtr errorOut, int errorLen);

        [DllImport(LibmuseDll)]
        private static extern int IxLibmuseVersion(IntPtr version, int versionLen, IntPtr errorOut, int errorLen);

        [DllImport(LibmuseDll)]
        private static extern int IxInitialize(IntPtr errorOut, int errorLen);

        // muse manager
        [DllImport(LibmuseDll)]
        private static extern int IxStartListening(IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxStopListening(IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxSetMuseListener(ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxSetLogListener(ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetAdvertisingStats(string macAddress, IntPtr jsonOut, int jsonLen, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxResetAdvertisingStats(IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxRemoveFromListAfter(long time, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetMuses(IntPtr jsonOut, int jsonLen, IntPtr errorOut, int errorLen);

        // muse
        [DllImport(LibmuseDll)]
        private static extern int IxRegisterConnectionListener(string macAddress, ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxUnregisterConnectionListener(string macAddress, ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxRegisterDataListener(string macAddress, ApiCallback listener, MuseDataPacketType type, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxUnregisterDataListener(string macAddress, ApiCallback listener, MuseDataPacketType type, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxRegisterErrorListener(string macAddress, ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxUnregisterErrorListener(string macAddress, ApiCallback listener, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxUnregisterAllListeners(string macAddress, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxSetPreset(string macAddress, MusePreset preset, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxEnableDataTransmission(string macAddress, bool enable, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxSetNotchFrequency(string macAddress, NotchFrequency frequency, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxEnableException(string macAddress, bool enable, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxConnect(string macAddress, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxDisconnect(string macAddress, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxExecute(string macAddress, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxRunAsynchronously(string macAddress, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxSetNumConnectTries(string macAddress, int numTries, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetMuseConfiguration(string macAddress, IntPtr jsonOut, int jsonLen, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetMuseVersion(string macAddress, IntPtr jsonOut, int jsonLen, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetConnectionState(string macAddress, out ConnectionState connectionState, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetRssi(string macAddress, out double rssi, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetLastDiscoveredTime(string macAddress, out double time, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetName(string macAddress, IntPtr nameOut, int nameLen, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxGetModel(string macAddress, IntPtr jsonOut, int jsonLen, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxIsPaired(string macAddress, out bool isPaired, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxIsLowEnergy(string macAddres, out bool isLowEnergy, IntPtr errorOut, int errorLen);
        [DllImport(LibmuseDll)]
        private static extern int IxIsConnectable(string macAddres, out bool isConnectable, IntPtr errorOut, int errorLen);

        public static string ApiVersion()
        {
            lock (bufferLock)
            {
                if (IxApiVersion(stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static string LibmuseVersion()
        {
            lock (bufferLock)
            {
                if (IxLibmuseVersion(stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static void Initialize()
        {
            lock (bufferLock)
            {
                if (IxInitialize(errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void StartListening()
        {
            lock (bufferLock)
            {
                if (IxStartListening(errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void StopListening()
        {
            lock (bufferLock)
            {
                if (IxStopListening(errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void SetMuseListener(ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxSetMuseListener(listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void SetLogListener(ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxSetLogListener(listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void RemoveFromListAfter(long time)
        {
            lock (bufferLock)
            {
                if (IxRemoveFromListAfter(time, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static string GetMuses()
        {
            lock (bufferLock)
            {
                var err = IxGetMuses(stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength);
                if (err == 0)
                {
                    return Marshal.PtrToStringAnsi(stringBuffer);
                }
                else if (err > 0)
                {
                    // buffer too small, returned error is required size
                    Marshal.FreeHGlobal(stringBuffer);
                    stringBufferLength = (int)(err * 1.5);
                    stringBuffer = Marshal.AllocHGlobal(stringBufferLength);
                    return GetMuses();
                }
                throw ApiError();
            }
        }

        // muse
        public static void RegisterConnectionListener(string macAddress, ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxRegisterConnectionListener(macAddress, listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void UnregisterConnectionListener(string macAddress, ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxUnregisterConnectionListener(macAddress, listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void RegisterDataListener(string macAddress, ApiCallback listener, MuseDataPacketType type)
        {
            lock (bufferLock)
            {
                if (IxRegisterDataListener(macAddress, listener, type, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void UnregisterDataListener(string macAddress, ApiCallback listener, MuseDataPacketType type)
        {
            lock (bufferLock)
            {
                if (IxUnregisterDataListener(macAddress, listener, type, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void RegisterErrorListener(string macAddress, ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxRegisterErrorListener(macAddress, listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void UnregisterErrorListener(string macAddress, ApiCallback listener)
        {
            lock (bufferLock)
            {
                if (IxUnregisterErrorListener(macAddress, listener, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void UnregisterAllListeners(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxUnregisterAllListeners(macAddress, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void SetPreset(string macAddress, MusePreset preset)
        {
            lock (bufferLock)
            {
                if (IxSetPreset(macAddress, preset, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void EnableDataTransmission(string macAddress, bool enable)
        {
            lock (bufferLock)
            {
                if (IxEnableDataTransmission(macAddress, enable, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void SetNotchFrequency(string macAddress, NotchFrequency frequency)
        {
            lock (bufferLock)
            {
                if (IxSetNotchFrequency(macAddress, frequency, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void EnableException(string macAddress, bool enable)
        {
            lock (bufferLock)
            {
                if (IxEnableException(macAddress, enable, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void Connect(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxConnect(macAddress, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void Disconnect(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxDisconnect(macAddress, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void Execute(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxExecute(macAddress, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void RunAsynchronously(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxRunAsynchronously(macAddress, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static void SetNumConnectTries(string macAddress, int numTries)
        {
            lock (bufferLock)
            {
                if (IxSetNumConnectTries(macAddress, numTries, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
            }
        }

        public static string GetMuseConfiguration(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetMuseConfiguration(macAddress, stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static string GetMuseVersion(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetMuseVersion(macAddress, stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static ConnectionState GetConnectionState(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetConnectionState(macAddress, out var state, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return state;
            }
        }

        public static double GetRssi(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetRssi(macAddress, out var rssi, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return rssi;
            }
        }

        public static double GetLastDiscoveredTime(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetLastDiscoveredTime(macAddress, out var time, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return time;
            }
        }

        public static string GetName(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetName(macAddress, stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static string GetModel(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxGetModel(macAddress, stringBuffer, stringBufferLength, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return Marshal.PtrToStringAnsi(stringBuffer);
            }
        }

        public static bool IsPaired(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxIsPaired(macAddress, out var isPaired, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return isPaired;
            }
        }

        public static bool IsLowEnergy(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxIsPaired(macAddress, out var isLowEnergy, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return isLowEnergy;
            }
        }

        public static bool IsConnectable(string macAddress)
        {
            lock (bufferLock)
            {
                if (IxIsConnectable(macAddress, out var isConnectable, errorBuffer, ErrorBufferLength) != 0)
                {
                    throw ApiError();
                }
                return isConnectable;
            }
        }

        private static ApiException ApiError(string message = null, [CallerMemberName] string callingMethod = null)
        {
            var err = Marshal.PtrToStringAnsi(errorBuffer);
            if (string.IsNullOrEmpty(err) && message == null)
            {
                message = "An exception was raised from the native dll but no error message was found";
            }
            else if (message == null)
            {
                message = err;
            }
            else
            {
                message += $" {err}";
            }
            Marshal.WriteByte(errorBuffer, 0);
            return new ApiException($"Error calling {callingMethod}. {message}");
        }
    }

    public class ApiException : Exception
    {
        public ApiException(string message) : base(message) { }
    }
}
