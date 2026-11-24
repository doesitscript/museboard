import Darwin
import Foundation

// These fixtures link the real SDK and invoke its listeners with synthetic
// packet objects. They never start the LibMuse Bluetooth manager.
private final class FixtureDriver: BridgeDriver {
    let bluetoothPermission = BluetoothPermission.authorized
    var calls: [String] = []
    var onRelease: () -> Void = {}

    func startDiscovery() { calls.append("scan") }
    func stopDiscovery() { calls.append("stop scan") }
    func connect(_ id: String) -> Bool {
        calls.append("connect")
        return true
    }
    func disconnect() { calls.append("disconnect") }
    func releaseResources() {
        calls.append("release")
        onRelease()
    }
}

private final class Fixture {
    let driver = FixtureDriver()
    let device = Device(id: "fixture-id", name: "Fixture Muse")
    var events: [Event] = []

    func bridge(
        mode: Mode, scanSeconds: TimeInterval = 3, send: @escaping (Event) -> Bool = { _ in true }
    ) -> Bridge {
        Bridge(mode: mode, scanSeconds: scanSeconds, driver: driver, now: {
            ProcessInfo.processInfo.systemUptime
        }) { [unowned self] event in
            events.append(event)
            return send(event)
        }
    }

    func runScan(
        with input: Pipe, scanSeconds: TimeInterval, overflow: FailureFlag = FailureFlag()
    ) -> (code: Int32, diagnostic: String?) {
        let output = FileHandle(forWritingAtPath: "/dev/null")!
        defer { try? output.close() }
        let writer = EventWriter(output: output)
        let bridge = bridge(mode: .scan, scanSeconds: scanSeconds, send: writer.send)
        var diagnostic: String?
        let code = runWorker(
            bridge: bridge, writer: writer,
            callbackOverflow: overflow, input: input.fileHandleForReading.fileDescriptor
        ) { diagnostic = $0 }
        return (code, diagnostic)
    }
}

private func runCallbacks() -> Bool {
    let fixture = Fixture()
    let bridge = fixture.bridge(mode: .connect(fixture.device.id))
    let listener = MuseDriver()
    listener.bridge = bridge
    bridge.start()
    bridge.discovered([fixture.device])
    listener.receive(
        IXNMuseConnectionPacket(previousConnectionState: .unknown, currentConnectionState: .connecting),
        muse: nil
    )
    listener.receive(
        IXNMuseConnectionPacket(previousConnectionState: .connecting, currentConnectionState: .connected),
        muse: nil
    )
    let timestamp: Int64 = 9_007_199_254_740_993
    let packet = IXNMuseDataPacket.make(.eeg, timestamp: timestamp, values: [10, 20, 30, 40].map(NSNumber.init))
    listener.receive(packet, muse: nil)
    drainMainCallbacks()
    return fixture.events == [
        .connection(.scanning, fixture.device.id), .connection(.connecting, fixture.device.id),
        .connection(.connected, fixture.device.id), .eeg(timestamp, [10, 20, 30, 40]),
    ]
}

private func runInvalidPacket(_ values: [Double]) -> Bool {
    let fixture = Fixture()
    let bridge = fixture.bridge(mode: .connect(fixture.device.id))
    let listener = MuseDriver()
    listener.bridge = bridge
    bridge.start()
    bridge.discovered([fixture.device])
    bridge.connection(.connected)
    let packet = IXNMuseDataPacket.make(.eeg, timestamp: 1, values: values.map(NSNumber.init))
    listener.receive(packet, muse: nil)
    drainMainCallbacks()
    return fixture.events.last == .error("The SDK returned an invalid EEG packet.")
        && fixture.driver.calls.last == "disconnect"
}

private func runLog(_ severity: IXNSeverity, expect expected: Event, code: Int32?) -> Bool {
    let fixture = Fixture()
    let bridge = fixture.bridge(mode: .scan)
    let listener = MuseDriver()
    listener.bridge = bridge
    bridge.start()
    listener.receiveLog(
        IXNLogPacket(severity: severity, raw: true, tag: "fixture-tag", timestamp: 0, message: "fixture raw log")
    )
    drainMainCallbacks()
    return fixture.events == [expected] && bridge.exitCode == code
}

private func drainMainCallbacks() {
    // The sentinel queues after all listener work and proves the main queue ran.
    var done = false
    DispatchQueue.main.async { done = true }
    let deadline = Date(timeIntervalSinceNow: 1)
    while !done && Date() < deadline {
        _ = RunLoop.main.run(mode: .default, before: deadline)
    }
    precondition(done)
}

private func stopScan(payload: String?) -> Bool {
    let fixture = Fixture()
    let input = Pipe()
    if let payload = payload { try! input.fileHandleForWriting.write(contentsOf: Data(payload.utf8)) }
    try! input.fileHandleForWriting.close()
    let result = fixture.runScan(with: input, scanSeconds: 0.3)
    return result.code == 0 && fixture.events.isEmpty
        && fixture.driver.calls == ["scan", "stop scan", "release"]
}

private func overflowAtTerminal() -> Bool {
    let fixture = Fixture()
    let overflow = FailureFlag()
    fixture.driver.onRelease = overflow.mark
    let input = Pipe()
    defer { try? input.fileHandleForWriting.close() }
    let result = fixture.runScan(with: input, scanSeconds: 0, overflow: overflow)
    return fixture.events == [.devices([])] && result.code == 1
        && result.diagnostic == "Native Bluetooth callbacks exceeded the queue capacity."
}

private var failed = false
private func check(_ name: String, _ result: Bool) {
    print("\(name) \(result ? "PASSED" : "FAILED")")
    if !result { failed = true }
}

guard CommandLine.arguments.count == 2 else { exit(2) }
let expectedVersion = CommandLine.arguments[1]
check("linked archive version", LinkedSDK.libraryVersion == expectedVersion)
check("linked version gate", LinkedSDK.libraryMatchesPackage == (LinkedSDK.version == expectedVersion))
check("connection and four-channel EEG callbacks", runCallbacks())
check("short vendor EEG packet fails safely", runInvalidPacket([1, 2, 3]))
check("nonfinite vendor EEG packet fails safely", runInvalidPacket([1, 2, 3, .infinity]))
check("warning callback stays redacted", runLog(.sevWarn, expect: .log("LibMuse reported a warning."), code: nil))
check("error callback fails", runLog(.sevError, expect: .error("LibMuse reported an error."), code: 1))
check("fatal callback fails", runLog(.sevFatal, expect: .error("LibMuse reported a fatal error."), code: 1))
check("stop command cancels scan", stopScan(payload: "{\"command\":\"stop\"}\n"))
check("stdin EOF cancels scan", stopScan(payload: nil))
check("terminal snapshot cannot mask callback overflow", overflowAtTerminal())
exit(failed ? 1 : 0)
