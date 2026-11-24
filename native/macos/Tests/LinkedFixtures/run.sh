#!/usr/bin/env bash
set -euo pipefail
version="${1:?SDK release}"
floor="${2:?SDK deployment floor}"
definition="${3:-MUSE_SDK_${version//./_}}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
framework_parent="$root/.work/labs/macos-$version/libmuse_macos_$version/examples/MuseStatsMac"
sdk_path="$(/usr/bin/xcrun --sdk macosx --show-sdk-path)"
mkdir -p "$root/.artifacts/labs/native-helper"
out="$root/.artifacts/labs/native-helper/linked-$version-$definition"
/usr/bin/xcrun --sdk macosx swiftc -sdk "$sdk_path" -target "$(uname -m)-apple-macosx$floor" \
    -D "$definition" -F "$framework_parent" \
    -Xcc -I -Xcc "$framework_parent/Muse.framework/Headers" \
    -import-objc-header "$root/native/macos/Sources/MuseBridge/MuseBridge.h" \
    -framework Muse -framework CoreBluetooth -framework QuartzCore -lc++ \
    "$root/native/macos/Sources/MuseBridgeCore/Bridge.swift" \
    "$root/native/macos/Sources/MuseBridge/"{MuseDriver,Runtime,Transport}.swift \
    "$root/native/macos/Tests/LinkedFixtures/main.swift" -o "$out"
"$out" "$version"
