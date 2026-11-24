import CoreBluetooth
import Foundation

enum LinkedSDK {
    #if MUSE_SDK_7_1_1
    static let version = "7.1.1"
    #elseif MUSE_SDK_7_2_2
    static let version = "7.2.2"
    #elseif MUSE_SDK_8_0_0
    static let version = "8.0.0"
    #elseif MUSE_SDK_8_0_5
    static let version = "8.0.5"
    #elseif MUSE_SDK_8_0_9
    static let version = "8.0.9"
    #else
    #error("Select the version of the verified Muse.framework linked to this worker.")
    #endif

    static var libraryVersion: String? {
        guard let release = IXNLibmuseVersion.instance() else { return nil }
        return "\(release.getMajor()).\(release.getMinor()).\(release.getPatch())"
    }

    static var libraryMatchesPackage: Bool { libraryVersion == version }

    // The original 7.2.2 Mac sample is the only one to choose preset 51.
    #if MUSE_SDK_7_2_2
    static let preset = IXNMusePreset.preset51
    #else
    static let preset = IXNMusePreset.preset21
    #endif

}

final class MuseDriver: NSObject, BridgeDriver, IXNMuseListener, IXNMuseConnectionListener,
    IXNMuseDataListener, IXNMuseErrorListener, IXNLogListener
{
    weak var bridge: Bridge?
    private var manager: IXNMuseManager?
    private var selectedMuse: IXNMuse?
    private var active = false
    private var loggedSeverities: Set<Int> = []
    private let pendingCallbacks = DispatchSemaphore(value: 512)

    var bluetoothPermission: BluetoothPermission {
        switch CBManager.authorization {
        case .allowedAlways: return .authorized
        case .notDetermined: return .pending
        case .denied, .restricted: return .denied
        @unknown default: return .denied
        }
    }

    func startDiscovery() {
        active = true
        IXNLogManager.instance()?.setLogListener(self)
        let manager: IXNMuseManager = IXNMuseManagerMac()
        self.manager = manager
        manager.removeFromList(after: 10)
        manager.setMuseListener(self)
        manager.startListening()
    }

    func stopDiscovery() {
        manager?.stopListening()
    }

    func connect(_ id: String) -> Bool {
        guard let muse = manager?.getMuses().first(where: { $0.getMacAddress() == id }) else {
            return false
        }
        selectedMuse = muse
        muse.unregisterAllListeners()
        muse.register(self as IXNMuseConnectionListener)
        muse.register(self as IXNMuseDataListener, type: .eeg)
        muse.register(self as IXNMuseErrorListener)
        // TODO: Validate an MS-03 hardware profile before selecting its preset.
        // The headers assign Athena preset 1021, but getModel() returns MU-02
        // before CONNECTED. Trial preset/timing changes did not resolve the
        // live SDK StartStreaming/BadStateError; see the connection research.
        // Preserve the vendor example until the SDK startup issue is resolved.
        muse.setPreset(LinkedSDK.preset)
        muse.runAsynchronously()
        return true
    }

    func disconnect() {
        selectedMuse?.disconnect()
    }

    func releaseResources() {
        guard active else { return }
        active = false
        manager?.setMuseListener(nil)
        selectedMuse?.unregisterAllListeners()
        selectedMuse?.unregisterErrorListener(self)
        IXNLogManager.instance()?.setLogListener(nil)
        selectedMuse = nil
        manager = nil
    }

    func museListChanged() {
        deliver { driver, bridge in
            var seen: Set<String> = []
            let devices = (driver.manager?.getMuses() ?? []).compactMap { muse -> Device? in
                let id = muse.getMacAddress()
                guard !id.isEmpty, seen.insert(id).inserted else { return nil }
                let name = muse.getName()
                return Device(id: id, name: name.isEmpty ? "Muse" : name)
            }
            bridge.discovered(devices)
        }
    }

    func receive(_ packet: IXNMuseConnectionPacket, muse: IXNMuse?) {
        let state = packet.currentConnectionState
        deliver { _, bridge in
            switch state {
            case .connecting:
                bridge.connection(.connecting)
            case .connected:
                bridge.connection(.connected)
            case .disconnected:
                bridge.connection(.disconnected)
            case .needsUpdate:
                bridge.fail("The headband firmware needs an update.")
            case .needsLicense:
                bridge.fail("The SDK reported an invalid headband license.")
            case .unknown:
                break
            @unknown default:
                bridge.fail("The SDK returned an unknown connection state.")
            }
        }
    }

    func receive(_ packet: IXNMuseDataPacket?, muse: IXNMuse?) {
        guard let packet = packet, packet.packetType() == .eeg else { return }
        let timestamp = packet.timestamp()
        let channels: [IXNEeg] = [.EEG1, .EEG2, .EEG3, .EEG4]
        let values = packet.valuesSize() >= channels.count
            ? channels.map { packet.getEegChannelValue($0) }
            : []
        deliver { _, bridge in
            bridge.eeg(timestamp: timestamp, values: values)
        }
    }

    func receive(_ packet: IXNMuseArtifactPacket, muse: IXNMuse?) {}

    func receiveError(_ error: IXNError, muse: IXNMuse?) {
        deliver { _, bridge in bridge.fail("The SDK reported a headband communication error.") }
    }

    func receiveLog(_ log: IXNLogPacket) {
        let severity = log.severity
        // Free-form vendor messages may include private sensor or device data.
        // Report only fixed descriptions, once per severity per run.
        let message: String
        switch severity {
        case .sevInfo: message = "LibMuse reported an informational event."
        case .sevWarn: message = "LibMuse reported a warning."
        case .sevError: message = "LibMuse reported an error."
        case .sevFatal: message = "LibMuse reported a fatal error."
        default: return
        }
        deliver { driver, bridge in
            guard driver.loggedSeverities.insert(severity.rawValue).inserted else { return }
            if severity == .sevError || severity == .sevFatal {
                bridge.fail(message)
            } else {
                bridge.log(message)
            }
        }
    }

    private func deliver(_ callback: @escaping (MuseDriver, Bridge) -> Void) {
        guard pendingCallbacks.wait(timeout: .now()) == .success else {
            // A single run-loop health check in main handles saturation without
            // queuing one extra task for every callback we could not accept.
            callbackOverflow.mark()
            return
        }
        DispatchQueue.main.async { [self] in
            defer { pendingCallbacks.signal() }
            // The bridge checks phase before accepting queued callbacks.
            guard let bridge = bridge else { return }
            callback(self, bridge)
        }
    }

    let callbackOverflow = FailureFlag()
}
