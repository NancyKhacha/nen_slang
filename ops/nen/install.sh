#!/bin/sh
# Install units only. Never starts the job, changes GitHub or activates a paid service.
set -eu
cd "$(dirname "$0")/../.."
test "$(id -u)" = 0 || { echo "Run as administrator"; exit 1; }
test "$(pwd -P)" = /opt/nen-slang || { echo "Install the checkout at /opt/nen-slang"; exit 1; }
test -d node_modules || { echo "Run npm ci --include=dev as the deploy user"; exit 1; }
command -v systemctl >/dev/null
command -v git >/dev/null
/usr/bin/python3 -B -m unittest discover -s ops/nen
id nen-agent >/dev/null 2>&1 || useradd --system --user-group --home-dir /var/lib/nen-watch --shell /usr/sbin/nologin nen-agent
install -d -o nen-agent -g nen-agent -m 0750 /var/lib/nen-watch
install -d -o nen-agent -g nen-agent -m 0755 /srv/nen-slang
install -d -m 0700 /etc/nen-slang
if [ ! -e /etc/nen-slang/agent.env ]; then
 install -m 0600 ops/nen/agent.env.example /etc/nen-slang/agent.env
fi
runuser -u nen-agent -- node -e "if (+process.versions.node.split('.')[0]<22)process.exit(1); require('@napi-rs/canvas')"
install -m 0644 ops/nen/nen-watch.service ops/nen/nen-watch.timer /etc/systemd/system/
systemctl daemon-reload
systemd-analyze calendar '*-*-* 09:00:00 Europe/Moscow'
echo "Installed. See docs/AGENT.md for activation."
