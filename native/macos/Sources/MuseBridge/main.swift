import Darwin
import Foundation

private struct Arguments {
    let mode: Mode
    let scanSeconds: TimeInterval

    init?(_ arguments: [String]) {
        guard arguments.count >= 3, arguments[0] == "--sdk-version",
            arguments[1] == LinkedSDK.version
        else { return nil }

        switch arguments[2] {
        case "scan":
            mode = .scan
            if arguments.count == 3 {
                scanSeconds = 3
            } else {
                guard arguments.count == 5, arguments[3] == "--seconds",
                    let seconds = Int(arguments[4]), (1...5).contains(seconds)
                else { return nil }
                scanSeconds = TimeInterval(seconds)
            }
        case "connect":
            guard arguments.count == 5, arguments[3] == "--device-id",
                !arguments[4].isEmpty, arguments[4].utf8.count <= 4096
            else { return nil }
            mode = .connect(arguments[4])
            scanSeconds = 3
        default:
            return nil
        }
    }
}

private func run() -> Int32 {
    signal(SIGPIPE, SIG_IGN)
    guard let streams = StandardStreams.redirectVendorOutput() else { return 1 }
    guard let arguments = Arguments(Array(CommandLine.arguments.dropFirst())) else {
        streams.report("Use --sdk-version VERSION followed by scan [--seconds 1..5] or connect --device-id ID.")
        return 2
    }

    guard LinkedSDK.libraryMatchesPackage else {
        streams.report("The linked LibMuse version does not match the selected SDK.")
        return 1
    }

    let driver = MuseDriver()
    let writer = EventWriter(output: streams.output)
    let uptime = { ProcessInfo.processInfo.systemUptime }
    let bridge = Bridge(
        mode: arguments.mode, scanSeconds: arguments.scanSeconds, driver: driver,
        now: uptime, send: writer.send
    )
    driver.bridge = bridge
    return runWorker(
        bridge: bridge, writer: writer,
        callbackOverflow: driver.callbackOverflow, report: streams.report
    )
}

exit(run())
