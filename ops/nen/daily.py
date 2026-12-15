"""One locked entry point for both the timer and manual operations."""
import fcntl
import os
import subprocess
import sys
from pathlib import Path
from watch import ROOT, main as collect


def run():
    base = Path(os.environ.get("WATCH_DIR", ROOT/"var"/"watch"))
    base.mkdir(exist_ok=True, parents=True)
    with (base/"agent.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print("NEN job is busy", file=sys.stderr)
            return 1
        args = sys.argv[1:] or ["daily"]
        status = collect() if args == ["daily"] else 0
        if args == ["daily"] and os.environ.get("NEN_AGENT_MODE", "off") == "off":
            return status
        child = subprocess.run(["node", str(ROOT/"ops/nen/agent/run.mjs"), *args], check=False)
        return child.returncode or status


if __name__ == "__main__":
    sys.exit(run())
