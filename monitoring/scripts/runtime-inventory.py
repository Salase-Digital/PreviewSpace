#!/usr/bin/env python3
"""Publish Docker inventory and registered PreviewSpace routes to Node Exporter."""

import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time


def docker_rows():
    result = subprocess.run(
        ["docker", "ps", "-a", "--format", "{{json .}}"],
        check=True, capture_output=True, text=True, timeout=8,
    )
    return {row["Names"]: row for row in map(json.loads, result.stdout.splitlines())}


def preview_routes(directory):
    if not directory.is_dir():
        raise FileNotFoundError(directory)
    for path in sorted(directory.glob("pr-*.yml")):
        name = path.stem
        if not re.fullmatch(r"pr-[1-9][0-9]{0,5}", name):
            continue
        try:
            http = json.loads(path.read_text(encoding="utf-8"))["http"]
            url = http["services"][name]["loadBalancer"]["servers"][0]["url"]
            match = re.fullmatch(rf"http://(previewspace-{name}-[0-9a-f]{{12}}-app-1):8080", url)
            if not match:
                raise ValueError(f"Unexpected preview upstream in {name}")
        except FileNotFoundError:
            continue
        yield name[3:], match[1]


def metric(name, value, **labels):
    def escape(text):
        return text.replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"')

    label_text = ",".join(f'{key}="{escape(text)}"' for key, text in labels.items())
    suffix = "{" + label_text + "}" if labels else ""
    return f"{name}{suffix} {value}"


def collect(directory):
    containers = docker_rows()
    running = {name: row for name, row in containers.items() if row["State"] == "running"}
    lines = [metric("previewspace_docker_running_containers", len(running))]
    for name, row in sorted(running.items()):
        lines.append(metric("previewspace_docker_container_running", 1,
                            container=name, image=row["Image"]))
    if directory is not None:
        previews = list(preview_routes(directory))
        lines.append(metric("previewspace_runtime_registered_previews", len(previews)))
        for pr, name in previews:
            lines.append(metric("previewspace_runtime_preview_registered", 1, pr=pr))
    lines.append(metric("previewspace_inventory_last_success_timestamp_seconds", int(time.time())))
    return lines


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--routes", type=Path)
    args = parser.parse_args()
    lines = collect(args.routes)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=args.output.parent,
                                         prefix=".inventory-", delete=False) as file:
            temporary = Path(file.name)
            file.write("\n".join(lines) + "\n")
        os.chmod(temporary, 0o644)
        temporary.replace(args.output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
