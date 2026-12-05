#!/bin/sh
# Builds auzslab-agent_<version>_<arch>.deb from target/release/auzslab-agent. Run from the agent folder after `cargo build --release`.
set -e
V=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1); ARCH=${1:-$(dpkg --print-architecture)}
R=target/deb/auzslab-agent_${V}_${ARCH}; rm -rf "$R"; mkdir -p "$R/DEBIAN" "$R/usr/bin" "$R/usr/share/applications" "$R/usr/share/doc/auzslab-agent"
install -m 0755 target/release/auzslab-agent "$R/usr/bin/auzslab-agent"
cat > "$R/usr/share/applications/auzslab-agent.desktop" <<D
[Desktop Entry]
Type=Application
Name=AUZslab Agent
Comment=Connects AUZslab apps to the printers on this computer
Exec=/usr/bin/auzslab-agent
Terminal=false
Categories=Utility;
D
cat > "$R/usr/share/doc/auzslab-agent/README" <<D
Start AUZslab Agent from the applications menu. A tray icon appears; choose "Start when I sign in" there if you want it to start automatically.
D
cat > "$R/DEBIAN/control" <<D
Package: auzslab-agent
Version: $V
Section: utils
Priority: optional
Architecture: $ARCH
Depends: libgtk-3-0, libayatana-appindicator3-1 | libappindicator3-1, cups-client
Maintainer: AUZslab <hello@auzslab.in>
Description: AUZslab Agent
 Local bridge between AUZslab web apps and the printers on this computer.
D
dpkg-deb --build --root-owner-group "$R" >/dev/null; echo "target/deb/auzslab-agent_${V}_${ARCH}.deb"
