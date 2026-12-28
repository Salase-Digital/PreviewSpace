#!/usr/bin/env python3
'''Reconcile Prometheus preview probes from the live runtime route inventory.'''

import argparse
import json
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.parse import urlencode
from urllib.request import urlopen


def query(expression, at):
    url = "http://127.0.0.1:9090/api/v1/query?" + urlencode({"query": expression, "time": at})
    with urlopen(url, timeout=4) as response:
        payload = json.load(response)
    if payload["status"] != "success" or payload["data"]["resultType"] != "vector":
        raise RuntimeError("Prometheus did not return an instant vector")
    return payload["data"]["result"]


def targets():
    at = time.time()
    labels = '{job="hosts",host="runtime"}'
    fresh = (
        f'((time() - previewspace_inventory_last_success_timestamp_seconds{labels}) < 60)'
        f' and on(instance,job,host) (up{labels} == 1)'
    )
    count = query(f'previewspace_runtime_registered_previews{labels} and on(instance,job,host) ({fresh})', at)
    if len(count) != 1:
        raise RuntimeError("Missing or stale runtime inventory")
    rows = query(f'previewspace_runtime_preview_registered{labels} == 1 and on(instance,job,host) ({fresh})', at)
    prs = [row["metric"]["pr"] for row in rows]
    if len(prs) != int(count[0]["value"][1]) or len(set(prs)) != len(prs):
        raise RuntimeError("Runtime preview count and route labels disagree")
    if any(not re.fullmatch(r"[1-9][0-9]{0,5}", pr) for pr in prs):
        raise ValueError("Invalid PR label in runtime inventory")
    return [{
        "targets": [f"https://previews.previewspace-salase.duckdns.org/pr-{pr}/health"],
        "labels": {"pr": pr},
    } for pr in sorted(prs, key=int)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    output = parser.parse_args().output
    content = json.dumps(targets(), indent=2) + "\n"
    if output.exists() and output.read_text(encoding="utf-8") == content:
        return
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent,
                                         prefix=".runtime-previews-", delete=False) as file:
            temporary = Path(file.name)
            file.write(content)
        os.chmod(temporary, 0o644)
        temporary.replace(output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
