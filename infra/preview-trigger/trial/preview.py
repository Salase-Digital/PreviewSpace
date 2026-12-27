"""Fake public previews: a healthy page that shows a deployed commit after a delay."""

import re
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# Keeps the old version online for a while after the build has finished.
DELAY = 9


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        match = re.fullmatch(r"/pr-([0-9]+)/(health)?", self.path)
        file = Path("/shared") / match[1] if match else None
        commit = file.read_text().strip() if file and file.exists() and time.time() - file.stat().st_mtime > DELAY else "0" * 40
        body = b'{"status":"ok"}' if match and match[2] else f"<strong>{commit}</strong>".encode()
        self.send_response(200 if match else 404)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


ThreadingHTTPServer(("", 8080), Handler).serve_forever()
