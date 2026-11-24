import Darwin
import Foundation

final class FailureFlag {
    private let lock = NSLock()
    private var failed = false

    var isSet: Bool {
        lock.lock()
        defer { lock.unlock() }
        return failed
    }

    func mark() {
        lock.lock()
        failed = true
        lock.unlock()
    }
}

final class EventWriter {
    private let output: FileHandle
    private let queue = DispatchQueue(label: "org.museboard.bridge.stdout")
    private let capacity = DispatchSemaphore(value: 256)
    private let pending = DispatchGroup()
    private let encoder = JSONEncoder()
    private var sequence = 0
    let failure = FailureFlag()

    init(output: FileHandle) {
        self.output = output
    }

    var isDrained: Bool { pending.wait(timeout: .now()) == .success }

    func send(_ event: Event) -> Bool {
        guard !failure.isSet, capacity.wait(timeout: .now()) == .success else {
            failure.mark()
            return false
        }
        pending.enter()
        queue.async { [self] in
            defer {
                capacity.signal()
                pending.leave()
            }
            guard !failure.isSet else { return }
            do {
                let record = EventRecord(sdkVersion: LinkedSDK.version, sequence: sequence, event: event)
                var data = try encoder.encode(record)
                // The Python reader counts the terminating newline toward its limit.
                guard data.count < 100_000 else {
                    failure.mark()
                    return
                }
                data.append(0x0A)
                try output.write(contentsOf: data)
                sequence += 1
            } catch {
                // The bytes may contain EEG. Report only the transport failure.
                failure.mark()
            }
        }
        return true
    }
}

enum Control {
    case stop, invalid

    static func readFromInput(_ descriptor: Int32) -> Control {
        var line = Data()
        var buffer = [UInt8](repeating: 0, count: 256)
        while line.count < 1024 {
            let count = buffer.withUnsafeMutableBytes {
                Darwin.read(descriptor, $0.baseAddress, $0.count)
            }
            if count == 0 { return line.isEmpty ? .stop : .invalid }
            if count < 0 {
                if errno == EINTR { continue }
                return .invalid
            }
            let chunk = buffer.prefix(count)
            if let end = chunk.firstIndex(of: 0x0A) {
                line.append(contentsOf: chunk.prefix(upTo: end))
                guard line.count <= 1024,
                    let payload = try? JSONSerialization.jsonObject(with: line) as? [String: String],
                    payload.count == 1,
                    let command = payload["command"],
                    command == "disconnect" || command == "stop"
                else { return .invalid }
                return .stop
            }
            line.append(contentsOf: chunk)
        }
        return .invalid
    }
}

struct StandardStreams {
    let output: FileHandle
    let diagnostics: FileHandle

    static func redirectVendorOutput() -> StandardStreams? {
        // LibMuse is linked into this process. Keep any vendor prints out of the
        // protocol and diagnostics streams, even before a listener is installed.
        let null = Darwin.open("/dev/null", O_WRONLY)
        guard null >= 0 else { return nil }
        defer { Darwin.close(null) }
        let output = Darwin.dup(STDOUT_FILENO)
        guard output >= 0 else { return nil }
        let diagnostics = Darwin.dup(STDERR_FILENO)
        guard diagnostics >= 0 else {
            Darwin.close(output)
            return nil
        }
        guard Darwin.dup2(null, STDOUT_FILENO) >= 0, Darwin.dup2(null, STDERR_FILENO) >= 0 else {
            Darwin.close(output)
            Darwin.close(diagnostics)
            return nil
        }
        return StandardStreams(
            output: FileHandle(fileDescriptor: output, closeOnDealloc: true),
            diagnostics: FileHandle(fileDescriptor: diagnostics, closeOnDealloc: true)
        )
    }

    func report(_ message: String) {
        try? diagnostics.write(contentsOf: Data((message + "\n").utf8))
    }
}
