// swift-tools-version: 5.7
import PackageDescription

let package = Package(
    name: "MuseBoardNative",
    platforms: [.macOS(.v11)],
    targets: [
        .target(name: "MuseBridgeCore"),
        .testTarget(name: "MuseBridgeCoreTests", dependencies: ["MuseBridgeCore"]),
    ]
)
