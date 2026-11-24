import Darwin
import Foundation

func runWorker(
    bridge: Bridge, writer: EventWriter, callbackOverflow: FailureFlag,
    input: Int32 = STDIN_FILENO, report: (String) -> Void
) -> Int32 {
    let uptime = { ProcessInfo.processInfo.systemUptime }
    DispatchQueue.global(qos: .userInitiated).async {
        let control = Control.readFromInput(input)
        DispatchQueue.main.async {
            switch control {
            case .stop:
                bridge.stop()
            case .invalid:
                bridge.fail("The parent sent an invalid native command.")
            }
        }
    }

    // Keep the default main run loop awake even before Bluetooth adds sources.
    let timer = Timer(timeInterval: 0.05, repeats: true) { _ in }
    RunLoop.main.add(timer, forMode: .default)
    defer { timer.invalidate() }
    bridge.start()
    while bridge.exitCode == nil {
        _ = RunLoop.main.run(mode: .default, before: Date(timeIntervalSinceNow: 0.05))
        if writer.failure.isSet { bridge.transportFailed() }
        if callbackOverflow.isSet { bridge.fail("Native Bluetooth callbacks exceeded the queue capacity.") }
        bridge.tick()
    }

    let flushDeadline = uptime() + 2
    while !writer.isDrained && !writer.failure.isSet && uptime() < flushDeadline {
        _ = RunLoop.main.run(mode: .default, before: Date(timeIntervalSinceNow: 0.05))
    }
    guard writer.isDrained, !writer.failure.isSet else {
        report("Native event output failed or exceeded its drain deadline.")
        return 1
    }
    // A terminal callback can finish the bridge before the main loop sees
    // saturation reported by a vendor thread. Check the sticky flag again.
    guard !callbackOverflow.isSet else {
        report("Native Bluetooth callbacks exceeded the queue capacity.")
        return 1
    }
    return bridge.exitCode ?? 1
}
