import importlib.util
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'openvpn' / 'status_to_metrics.py'
spec = importlib.util.spec_from_file_location('openvpn_metrics', SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def status(now, clients=(), separator=','):
    rows = [['TITLE', 'OpenVPN'], ['UPDATED', 'fictional', str(now)],
            ['HEADER', 'CLIENT_LIST', 'Common Name', 'Real Address', 'Connected Since (time_t)']]
    rows.extend([['CLIENT_LIST', name, 'redacted', str(start)] for name, start in clients])
    rows.append(['END'])
    return '\n'.join(separator.join(row) for row in rows) + '\n'


class StatusTests(unittest.TestCase):
    def test_zero_multiple_and_disconnect(self):
        now = 1700000100
        self.assertEqual(module.parse_status(status(now), now, 120), [])
        clients = [('fictional-a', now - 80), ('fictional-b', now - 20)]
        self.assertEqual(module.parse_status(status(now, clients, '\t'), now, 120), clients)
        output = module.render(module.parse_status(status(now, clients[:1]), now, 120), True, now)
        self.assertIn('previewspace_openvpn_sessions 1', output)
        self.assertNotIn('fictional-b', output)
        self.assertNotIn('redacted', output)

    def test_stale_and_truncated(self):
        with self.assertRaises(ValueError):
            module.parse_status(status(1000), 1201, 120)
        with self.assertRaises(ValueError):
            module.parse_status(status(1000).replace('END', ''), 1000, 120)
        with self.assertRaises(ValueError):
            module.parse_status(status(1000, [('fictional-a', 999), ('fictional-a', 999)]), 1000, 120)

    def test_unreadable_source_replaces_old_sessions(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / 'vpn.prom'
            source = Path(directory) / 'status'
            now = int(time.time())
            source.write_text(status(now, [('fictional-a', now - 1)]))
            command = [sys.executable, str(SCRIPT), '--status', str(source), '--output', str(out)]
            subprocess.run(command, check=True)
            self.assertIn('previewspace_openvpn_sessions 1', out.read_text())
            first = out.read_text()
            last_success = next(line for line in first.splitlines() if line.startswith('previewspace_openvpn_last_success_timestamp_seconds '))
            source.unlink()
            subprocess.run(command, check=True)
            result = out.read_text()
            self.assertIn('previewspace_openvpn_read_success 0', result)
            self.assertIn(last_success, result)
            self.assertNotIn('fictional-a', result)
            self.assertNotIn('previewspace_openvpn_sessions ', result)


if __name__ == '__main__':
    unittest.main()
