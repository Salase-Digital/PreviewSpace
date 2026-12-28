#!/bin/sh
set -eu

sudo -n bash -s -- "$(cd -- "$(dirname -- "$0")" && pwd)" <<'INSTALL_CLEANUP'
set -eu
test "$(hostname -s)" = ps-runtime01
test "$(id -u)" = 0
umask 077

wrapper=/usr/local/sbin/previewspace-runtime-ssh
helper=/usr/local/sbin/previewspace-cleanup-closed
rule=/etc/sudoers.d/previewspace-cleanup-closed
test ! -e "$helper"
test ! -e "$rule"
work=$(mktemp -d /root/previewspace-cleanup.XXXXXX)
cp -p "$wrapper" "$work/runtime-ssh.before"
printf 'SSH wrapper backup: %s/runtime-ssh.before\n' "$work"

install -m 755 "$1/app/cleanup-closed.py" "$work/helper"

/usr/bin/python3 -m py_compile "$work/helper"
/usr/bin/python3 -I "$work/helper" --dry-run

python3 - "$wrapper" "$work/runtime-ssh.next" <<'PY'
import sys
from pathlib import Path

source, target = map(Path, sys.argv[1:])
text = source.read_text()
anchor = 'case "${SSH_ORIGINAL_COMMAND:-}" in\n'
if text.count(anchor) != 1 or "cleanup-closed" in text:
    raise SystemExit("Unexpected SSH wrapper layout")
entries = (
    "    cleanup-closed-check) exec /usr/bin/sudo -n /usr/local/sbin/previewspace-cleanup-closed --dry-run ;;\n"
    "    cleanup-closed) exec /usr/bin/sudo -n /usr/local/sbin/previewspace-cleanup-closed --apply ;;\n"
)
target.write_text(text.replace(anchor, anchor + entries).replace(
    "Allowed commands: deploy, remove, promote-main-36",
    "Allowed commands: deploy, remove, promote-main-36, cleanup-closed-check, cleanup-closed",
))
PY

sh -n "$work/runtime-ssh.next"
printf '%s\n' 'previewspace-runtime-deploy ALL=(root) NOPASSWD: /usr/local/sbin/previewspace-cleanup-closed --dry-run, /usr/local/sbin/previewspace-cleanup-closed --apply' > "$work/sudoers"
visudo -cf "$work/sudoers"
install -o root -g root -m 755 "$work/helper" "$helper"
install -o root -g root -m 440 "$work/sudoers" "$rule"
visudo -c
next=$(mktemp /usr/local/sbin/.previewspace-runtime-ssh.XXXXXX)
install -o root -g root -m 755 "$work/runtime-ssh.next" "$next"
mv -f -- "$next" "$wrapper"
printf 'Cleanup commands installed.\n'
INSTALL_CLEANUP
