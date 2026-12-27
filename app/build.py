"""Version shown at the bottom of the page.

RELEASE is raised by hand for a bigger step. The build id is calculated from
the app files, so it changes by itself with every change to the app.
"""

import hashlib
from pathlib import Path

RELEASE = "2.0"
SOURCE = {".py", ".html", ".css", ".js", ".svg", ".txt"}


def build_id(folder=Path(__file__).parent):
    digest = hashlib.sha256()
    files = (path for path in folder.rglob("*") if path.suffix in SOURCE)
    for path in sorted(files, key=lambda path: path.relative_to(folder).as_posix()):
        digest.update(path.relative_to(folder).as_posix().encode() + b"\0")
        # Git on Windows may check out CRLF; the same code must give the same id.
        digest.update(path.read_bytes().replace(b"\r\n", b"\n") + b"\0")
    return digest.hexdigest()[:7]
