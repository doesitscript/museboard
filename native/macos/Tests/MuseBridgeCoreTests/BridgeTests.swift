import Foundation
import XCTest
@testable import MuseBridgeCore

final class BridgeTests: XCTestCase {
    private let device = Device(id: "device-id", name: "Nearby Muse")

    func testScanReturnsAnEmptySnapshotAndStopsDiscovery() {
        let harness = Harness(.scan)
        harness.bridge.start()
        XCTAssertNil(harness.bridge.exitCode)
        harness.advance(3)
        XCTAssertEqual(harness.driver.calls, ["scan", "stop scan", "release"])
        XCTAssertEqual(harness.events, [.devices([])])
        XCTAssertEqual(harness.bridge.exitCode, 0)
    }

    func testScanExplainsPendingPermissionWhenTheDeadlineExpires() {
        let harness = Harness(.scan)
        harness.driver.bluetoothPermission = .pending
        harness.bridge.start()
        XCTAssertNil(harness.bridge.exitCode)
        harness.advance(3)
        XCTAssertEqual(harness.events, [
            .error("Bluetooth permission is still pending. Allow access in macOS Bluetooth settings and retry."),
        ])
        XCTAssertEqual(harness.driver.calls, ["scan", "stop scan", "release"])
        XCTAssertEqual(harness.bridge.exitCode, 1)
    }

    func testPermissionGrantedDuringScanAllowsAnEmptySnapshot() {
        let harness = Harness(.scan)
        harness.driver.bluetoothPermission = .pending
        harness.bridge.start()
        harness.driver.bluetoothPermission = .authorized
        harness.advance(3)
        XCTAssertEqual(harness.events, [.devices([])])
        XCTAssertEqual(harness.bridge.exitCode, 0)
    }

    func testDiscoveryUsesTheLatestSnapshotAndSelectsByID() {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        let other = Device(id: "other", name: device.name)
        harness.bridge.discovered([other])
        harness.bridge.discovered([other, device])
        XCTAssertEqual(harness.driver.calls, ["scan", "stop scan", "connect device-id"])
        XCTAssertEqual(harness.events, [.connection(.scanning, device.id)])
    }

    func testCallbackOrderingPreservesIntegerTimestampAndChannelOrder() throws {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        harness.bridge.discovered([device])
        harness.bridge.eeg(timestamp: 1, values: [1, 2, 3, 4])
        harness.bridge.connection(.connecting)
        harness.bridge.connection(.connected)
        // Greater than the largest integer exactly representable as a Double.
        let timestamp: Int64 = 9_007_199_254_740_993
        harness.bridge.eeg(timestamp: timestamp, values: [1.5, 2.5, 3.5, 4.5])
        XCTAssertEqual(harness.events, [
            .connection(.scanning, device.id), .connection(.connecting, device.id),
            .connection(.connected, device.id), .eeg(timestamp, [1.5, 2.5, 3.5, 4.5]),
        ])
        let record = EventRecord(sdkVersion: "7.2.2", sequence: 3, event: try XCTUnwrap(harness.events.last))
        let data = try JSONEncoder().encode(record)
        let decoded = try JSONDecoder().decode(EegWireRecord.self, from: data)
        XCTAssertEqual(decoded.schema_version, 1)
        XCTAssertEqual(decoded.sdk_version, "7.2.2")
        XCTAssertEqual(decoded.sequence, 3)
        XCTAssertEqual(decoded.type, "eeg")
        XCTAssertEqual(decoded.timestamp_us, timestamp)
        XCTAssertEqual(decoded.channels, ["EEG1", "EEG2", "EEG3", "EEG4"])
        XCTAssertEqual(decoded.values, [1.5, 2.5, 3.5, 4.5])
    }

    func testInvalidEegFailsAndWaitsForDisconnectBeforeReleasing() {
        for (timestamp, values): (Int64, [Double]) in [(-1, [1, 2, 3, 4]), (1, [1, 2, 3, .nan]), (1, [1, 2, 3])] {
            let harness = connected()
            harness.bridge.eeg(timestamp: timestamp, values: values)
            XCTAssertEqual(harness.driver.calls.last, "disconnect")
            XCTAssertEqual(harness.events.last, .error("The SDK returned an invalid EEG packet."))
            XCTAssertNil(harness.bridge.exitCode)
            harness.bridge.connection(.disconnected)
            XCTAssertEqual(harness.driver.calls.last, "release")
            XCTAssertEqual(harness.bridge.exitCode, 1)
        }
    }

    func testDisconnectAndStopAreIdempotentAndReleaseAfterCallback() {
        let harness = connected()
        harness.bridge.stop()
        harness.bridge.stop()
        harness.bridge.eeg(timestamp: 1, values: [1, 2, 3, 4])
        XCTAssertEqual(harness.driver.calls.filter { $0 == "disconnect" }.count, 1)
        XCTAssertNil(harness.bridge.exitCode)
        harness.bridge.connection(.disconnected)
        XCTAssertEqual(harness.events.last, .connection(.disconnected, device.id))
        XCTAssertEqual(harness.driver.calls.last, "release")
        XCTAssertEqual(harness.driverCallAtSend.last, "release")
        XCTAssertEqual(harness.bridge.exitCode, 0)
    }

    func testRediscoveryFailureAndPermissionDenialAreExplicit() {
        let missing = Harness(.connect(device.id))
        missing.bridge.start()
        missing.advance(5)
        XCTAssertEqual(missing.events.last, .error("The selected device was not found. Scan again."))
        XCTAssertEqual(missing.bridge.exitCode, 1)

        let denied = Harness(.scan)
        denied.driver.bluetoothPermission = .denied
        denied.bridge.start()
        XCTAssertEqual(denied.events, [.error("Bluetooth access is denied. Check macOS Bluetooth permissions.")])
        XCTAssertEqual(denied.driver.calls, ["release"])
        XCTAssertEqual(denied.bridge.exitCode, 1)
    }

    func testStopWhileRediscoveringDoesNotCallDeviceDisconnect() {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        harness.bridge.stop()
        XCTAssertEqual(harness.events.last, .connection(.disconnected, device.id))
        XCTAssertEqual(harness.driver.calls, ["scan", "stop scan", "release"])
        XCTAssertEqual(harness.bridge.exitCode, 0)
    }

    func testConnectionAndDisconnectTimeoutsAreBounded() {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        harness.bridge.discovered([device])
        harness.advance(9)
        XCTAssertEqual(harness.events.last, .error("The SDK did not finish connecting."))
        XCTAssertEqual(harness.driver.calls.last, "disconnect")
        harness.advance(2)
        XCTAssertEqual(harness.driver.calls.last, "release")
        XCTAssertEqual(harness.bridge.exitCode, 1)
    }

    func testEarlyDisconnectFailsWithoutEmittingAFalseConnectionSuccess() {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        harness.bridge.discovered([device])
        harness.bridge.connection(.disconnected)
        XCTAssertEqual(harness.events.last, .error("The device disconnected while connecting."))
        XCTAssertEqual(harness.driver.calls.last, "release")
        XCTAssertEqual(harness.bridge.exitCode, 1)
    }

    func testOutputFailureStopsAcquisition() {
        let harness = connected()
        harness.discardOutput = true
        harness.bridge.eeg(timestamp: 3, values: [1, 2, 3, 4])
        XCTAssertEqual(harness.driver.calls.last, "disconnect")
        harness.bridge.connection(.disconnected)
        XCTAssertEqual(harness.driver.calls.last, "release")
        XCTAssertEqual(harness.bridge.exitCode, 1)
    }

    private func connected() -> Harness {
        let harness = Harness(.connect(device.id))
        harness.bridge.start()
        harness.bridge.discovered([device])
        harness.bridge.connection(.connected)
        return harness
    }
}

private struct EegWireRecord: Decodable {
    let schema_version: Int
    let sdk_version: String
    let sequence: Int
    let type: String
    let timestamp_us: Int64
    let channels: [String]
    let values: [Double]
}

private final class TestDriver: BridgeDriver {
    var bluetoothPermission = BluetoothPermission.authorized
    var calls: [String] = []

    func startDiscovery() { calls.append("scan") }
    func stopDiscovery() { calls.append("stop scan") }
    func connect(_ id: String) -> Bool {
        calls.append("connect \(id)")
        return true
    }
    func disconnect() { calls.append("disconnect") }
    func releaseResources() { calls.append("release") }
}

private final class Harness {
    let driver = TestDriver()
    var now: TimeInterval = 0
    var events: [Event] = []
    var driverCallAtSend: [String?] = []
    var discardOutput = false
    let mode: Mode

    lazy var bridge = Bridge(mode: mode, driver: driver, now: { [unowned self] in now }) { [unowned self] event in
        guard !discardOutput else { return false }
        events.append(event)
        driverCallAtSend.append(driver.calls.last)
        return true
    }

    init(_ mode: Mode) { self.mode = mode }
    func advance(_ seconds: TimeInterval) {
        now += seconds
        bridge.tick()
    }
}
