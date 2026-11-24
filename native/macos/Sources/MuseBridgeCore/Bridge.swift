import Foundation

struct Device: Codable, Equatable {
    let id: String
    let name: String
}

enum Mode {
    case scan
    case connect(String)

    var deviceID: String? {
        if case let .connect(id) = self { return id }
        return nil
    }
}

enum Connection: String {
    case scanning, connecting, connected, disconnected
}

enum Event: Equatable {
    case devices([Device])
    case connection(Connection, String)
    case eeg(Int64, [Double])
    case log(String)
    case error(String)
}

struct EventRecord: Encodable {
    let sdkVersion: String
    let sequence: Int
    let event: Event

    private enum CodingKeys: String, CodingKey {
        case schemaVersion = "schema_version"
        case sdkVersion = "sdk_version"
        case sequence, type, devices, state, message, channels, values
        case deviceID = "device_id"
        case timestamp = "timestamp_us"
    }

    func encode(to encoder: Encoder) throws {
        var record = encoder.container(keyedBy: CodingKeys.self)
        try record.encode(1, forKey: .schemaVersion)
        try record.encode(sdkVersion, forKey: .sdkVersion)
        try record.encode(sequence, forKey: .sequence)
        switch event {
        case let .devices(devices):
            try record.encode("devices", forKey: .type)
            try record.encode(devices, forKey: .devices)
        case let .connection(state, id):
            try record.encode("connection", forKey: .type)
            try record.encode(state.rawValue, forKey: .state)
            try record.encode(id, forKey: .deviceID)
        case let .eeg(timestamp, values):
            try record.encode("eeg", forKey: .type)
            try record.encode(timestamp, forKey: .timestamp)
            try record.encode(["EEG1", "EEG2", "EEG3", "EEG4"], forKey: .channels)
            try record.encode(values, forKey: .values)
        case let .log(message):
            try record.encode("log", forKey: .type)
            try record.encode(message, forKey: .message)
        case let .error(message):
            try record.encode("error", forKey: .type)
            try record.encode(message, forKey: .message)
        }
    }
}

enum BluetoothPermission {
    case authorized, pending, denied
}

protocol BridgeDriver {
    var bluetoothPermission: BluetoothPermission { get }
    func startDiscovery()
    func stopDiscovery()
    func connect(_ id: String) -> Bool
    func disconnect()
    func releaseResources()
}

/// Serializes discovery and connection callbacks on the main thread.
final class Bridge {
    private enum Phase {
        case idle, discovering, connecting, connected, disconnecting, finished
    }

    private let mode: Mode
    private let scanSeconds: TimeInterval
    private let driver: BridgeDriver
    private let now: () -> TimeInterval
    private let send: (Event) -> Bool
    private var phase = Phase.idle
    private var deadline: TimeInterval?
    private var snapshot: [Device] = []
    private var connectingReported = false
    private var failed = false
    private(set) var exitCode: Int32?

    init(
        mode: Mode, scanSeconds: TimeInterval = 3, driver: BridgeDriver,
        now: @escaping () -> TimeInterval, send: @escaping (Event) -> Bool
    ) {
        self.mode = mode
        self.scanSeconds = scanSeconds
        self.driver = driver
        self.now = now
        self.send = send
    }

    func start() {
        guard phase == .idle else { return }
        if driver.bluetoothPermission == .denied {
            fail(permissionError)
            return
        }
        if let id = mode.deviceID, !emit(.connection(.scanning, id)) { return }
        phase = .discovering
        deadline = now() + (mode.deviceID == nil ? scanSeconds : 5)
        driver.startDiscovery()
    }

    func discovered(_ devices: [Device]) {
        guard phase == .discovering else { return }
        snapshot = devices
        guard let id = mode.deviceID, devices.contains(where: { $0.id == id }) else { return }

        // The selected SDK object only exists in this process's discovery list.
        driver.stopDiscovery()
        phase = .connecting
        deadline = now() + 9
        if !driver.connect(id) {
            phase = .idle
            fail("The selected device is no longer available. Scan again.")
        }
    }

    func connection(_ state: Connection) {
        guard let id = mode.deviceID else { return }
        switch (phase, state) {
        case (.connecting, .connecting) where !connectingReported:
            connectingReported = true
            emit(.connection(.connecting, id))
        case (.connecting, .connected):
            phase = .connected
            deadline = nil
            emit(.connection(.connected, id))
        case (.connecting, .disconnected):
            phase = .idle
            fail("The device disconnected while connecting.")
        case (.connected, .disconnected), (.disconnecting, .disconnected):
            // A disconnected callback means no further device disconnect is necessary.
            finish(failed ? nil : .connection(.disconnected, id))
        default:
            break
        }
    }

    func eeg(timestamp: Int64, values: [Double]) {
        guard phase == .connected else { return }
        guard timestamp >= 0, values.count == 4, values.allSatisfy(\.isFinite) else {
            fail("The SDK returned an invalid EEG packet.")
            return
        }
        emit(.eeg(timestamp, values))
    }

    func log(_ message: String) {
        if phase == .discovering || phase == .connecting || phase == .connected {
            emit(.log(message))
        }
    }

    func fail(_ message: String) {
        guard phase != .finished, !failed else { return }
        failed = true
        emit(.error(message))
        stop()
    }

    func transportFailed() {
        guard !failed else { return }
        failed = true
        stop()
    }

    func stop() {
        switch phase {
        case .connecting, .connected:
            phase = .disconnecting
            deadline = now() + 2
            driver.disconnect()
        case .discovering:
            driver.stopDiscovery()
            let event = failed ? nil : mode.deviceID.map { Event.connection(.disconnected, $0) }
            finish(event)
        case .idle:
            finish()
        case .disconnecting, .finished:
            break
        }
    }

    func tick() {
        if phase == .discovering && driver.bluetoothPermission == .denied {
            fail(permissionError)
        }
        guard let deadline = deadline, now() >= deadline else { return }
        switch phase {
        case .discovering:
            if driver.bluetoothPermission == .pending {
                fail(
                    "Bluetooth permission is still pending. "
                        + "Allow access in macOS Bluetooth settings and retry."
                )
            } else if mode.deviceID == nil {
                // Stop scan before emitting its final snapshot.
                driver.stopDiscovery()
                finish(.devices(snapshot))
            } else {
                fail("The selected device was not found. Scan again.")
            }
        case .connecting:
            fail("The SDK did not finish connecting.")
        case .disconnecting:
            if !failed {
                failed = true
                emit(.error("The SDK did not confirm disconnection."))
            }
            finish()
        default:
            break
        }
    }

    private let permissionError = "Bluetooth access is denied. Check macOS Bluetooth permissions."

    @discardableResult
    private func emit(_ event: Event) -> Bool {
        guard send(event) else {
            transportFailed()
            return false
        }
        return true
    }

    private func finish(_ event: Event? = nil) {
        guard phase != .finished else { return }
        phase = .finished
        deadline = nil
        driver.releaseResources()
        if let event = event { emit(event) }
        exitCode = failed ? 1 : 0
    }
}
