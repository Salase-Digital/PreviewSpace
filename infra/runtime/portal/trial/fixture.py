"""Fake previews with controlled health responses for the portal trial."""

import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

OK = b'{"status":"ok"}'

# Prefix: delay in seconds, HTTP status, content type, body.
CASES = {
    "/pr-900500": (0, 500, "application/json", OK),
    "/pr-900302": (0, 302, "application/json", b""),
    "/pr-900200": (0, 200, "text/html", b"<!doctype html><p>ok</p>"),
    "/pr-900201": (0, 200, "application/json", b'{"status":"starting"}'),
    "/pr-900002": (2, 200, "application/json", OK),
    "/pr-900012": (12, 200, "application/json", OK),
}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Traefik adds this header when it strips the prefix.
        delay, status, content_type, body = CASES[self.headers["X-Forwarded-Prefix"]]
        time.sleep(delay)
        self.send_response(status)
        if status == 302:
            # The target is healthy, so following the redirect would look online.
            self.send_header("Location", "/health")
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


ThreadingHTTPServer(("", 8080), Handler).serve_forever()
