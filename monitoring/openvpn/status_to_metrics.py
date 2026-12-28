#!/usr/bin/env python3
"""Convert OpenVPN status-version 2/3 to node_exporter textfile metrics."""
import argparse
import csv
import io
import os
from pathlib import Path
import tempfile
import time


def parse_status(text, now, max_age):
    delimiter = '\t' if text.startswith('TITLE\t') else ','
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    if not rows or rows[-1] != ['END']:
        raise ValueError('incomplete status')
    updated = next((r for r in rows if r and r[0] in ('TIME', 'UPDATED')), None)
    if not updated or len(updated) < 3:
        raise ValueError('missing update epoch')
    age = now - int(updated[2])
    if age < -60 or age > max_age:
        raise ValueError('stale status')
    header = next((r[2:] for r in rows if r[:2] == ['HEADER', 'CLIENT_LIST']), None)
    if header is None:
        raise ValueError('missing client header')
    name = header.index('Common Name')
    start = header.index('Connected Since (time_t)')
    clients = []
    for row in rows:
        if row and row[0] == 'CLIENT_LIST':
            fields = row[1:]
            label = fields[name]
            epoch = int(fields[start])
            if not label or epoch <= 0 or epoch > now + 60:
                raise ValueError('invalid client')
            clients.append((label, epoch))
    if len(set(clients)) != len(clients):
        raise ValueError('duplicate client session')
    return clients


def escape(value):
    return value.replace('\\', '\\\\').replace('\n', '\\n').replace('"', '\\"')


def render(clients, success, last_success):
    lines = ['# HELP previewspace_openvpn_read_success Whether the last status read was valid and fresh.',
             '# TYPE previewspace_openvpn_read_success gauge',
             f'previewspace_openvpn_read_success {int(success)}',
             '# HELP previewspace_openvpn_last_success_timestamp_seconds Last successful status read.',
             '# TYPE previewspace_openvpn_last_success_timestamp_seconds gauge',
             f'previewspace_openvpn_last_success_timestamp_seconds {last_success}']
    if success:
        lines += ['# HELP previewspace_openvpn_sessions Active sessions.',
                  '# TYPE previewspace_openvpn_sessions gauge',
                  f'previewspace_openvpn_sessions {len(clients)}',
                  '# HELP previewspace_openvpn_client_connected_since_seconds Session start as Unix time.',
                  '# TYPE previewspace_openvpn_client_connected_since_seconds gauge']
        # Session start disambiguates simultaneous connections sharing a profile.
        for label, epoch in sorted(set(clients)):
            lines.append(f'previewspace_openvpn_client_connected_since_seconds{{client="{escape(label)}",session_start="{epoch}"}} {epoch}')
    return '\n'.join(lines) + '\n'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--status', required=True)
    parser.add_argument('--output', required=True)
    parser.add_argument('--max-age', type=int, default=120)
    args = parser.parse_args()
    if args.max_age <= 0:
        parser.error('max-age must be positive')
    output = Path(args.output)
    last_success = 0
    try:
        for line in output.read_text(encoding='utf-8').splitlines():
            if line.startswith('previewspace_openvpn_last_success_timestamp_seconds '):
                last_success = int(line.split()[1])
    except (OSError, ValueError, IndexError):
        pass
    now = int(time.time())
    try:
        clients = parse_status(Path(args.status).read_text(encoding='utf-8'), now, args.max_age)
        content = render(clients, True, now)
    except (OSError, ValueError, IndexError, UnicodeError, csv.Error):
        content = render([], False, last_success)
    # Rename within the same directory: node_exporter never reads a partial file.
    fd, temporary = tempfile.mkstemp(prefix='.openvpn-', suffix='.tmp', dir=output.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as stream:
            stream.write(content)
        os.chmod(temporary, 0o644)
        os.replace(temporary, output)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


if __name__ == '__main__':
    main()
