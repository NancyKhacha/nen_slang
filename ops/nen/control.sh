#!/bin/sh
set -eu
case "${1:-}" in
 status|publish|preview|rebuild|retry|reject) ;;
 *) echo 'Usage: sh ops/nen/control.sh status|preview|publish SLUG|rebuild|retry TERM|reject TERM'; exit 2 ;;
esac
exec systemd-run --quiet --wait --pipe --collect --uid=nen-agent --gid=nen-agent \
 -p WorkingDirectory=/opt/nen-slang -p EnvironmentFile=/etc/nen-slang/agent.env \
 -p NoNewPrivileges=yes -p ProtectSystem=strict -p ProtectHome=yes -p PrivateTmp=yes \
 -p "ReadWritePaths=/var/lib/nen-watch /srv/nen-slang" -p UMask=0022 \
 --setenv=WATCH_DIR=/var/lib/nen-watch /usr/bin/python3 -B ops/nen/daily.py "$@"
