#!/usr/bin/env python3
"""Print the number of the pull request that a main commit merged, or nothing."""

import json
import re
import sys
import time
import urllib.request

REPO = "Salase-Digital/PreviewSpace"


def merged_pr(commit, pulls):
    for pull in pulls:
        if pull["merged_at"] and pull["base"]["ref"] == "main" and pull["merge_commit_sha"] == commit:
            return pull["number"]
    return None


def main():
    commit = sys.argv[1]
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise SystemExit("Expected a full commit SHA")
    # GitHub can need a moment to link a new merge commit to its pull request.
    for attempt in range(4):
        if attempt:
            time.sleep(5)
        with urllib.request.urlopen(f"https://api.github.com/repos/{REPO}/commits/{commit}/pulls", timeout=10) as response:
            number = merged_pr(commit, json.load(response))
        if number:
            print(number)
            return
    print("No merged pull request found for this commit", file=sys.stderr)


if __name__ == "__main__":
    main()
