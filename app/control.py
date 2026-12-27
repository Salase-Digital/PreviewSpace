"""Shared mission state, kept in memory only.

There is no database: every preview container has its own crew, launches and
scores, and a new deployment starts clean. The app runs in one process with
several threads, so all access goes through one lock.
"""

import hashlib
import secrets
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass

ACTIVE_SECONDS = 10
LAUNCH_SECONDS = 10
MIN_TARGET = 60
MAX_TARGET = 1500
TARGET_PER_CREW = 40
TAPS_PER_SECOND = 15
TAP_BURST = 30
MAX_CREW = 500
MAX_RUNS = 500
TOP_SCORES = 8
# Generous upper bound on what a real game can score; stops hand-made requests.
POINTS_PER_SECOND = 80
POINTS_GRACE = 100

ADJECTIVES = (
    "Turbo", "Cosmic", "Sneaky", "Atomic", "Fearless", "Lunar", "Hyper", "Mellow",
    "Orbital", "Rusty", "Stellar", "Wobbly", "Quantum", "Brave", "Fuzzy", "Electric",
    "Golden", "Silent", "Cheerful", "Rapid", "Curious", "Mighty", "Dizzy", "Clever",
)
ANIMALS = (
    "Badger", "Otter", "Falcon", "Penguin", "Lynx", "Gecko", "Walrus", "Panda",
    "Raven", "Moose", "Koala", "Octopus", "Fox", "Hedgehog", "Narwhal", "Yak",
    "Toucan", "Beaver", "Ferret", "Llama", "Puffin", "Wombat", "Heron", "Tiger",
)


def callsign_for(crew_id):
    """Generated names only: the demo is public, so no free text on screen."""
    digest = hashlib.sha256(crew_id.encode()).digest()
    return f"{ADJECTIVES[digest[0] % len(ADJECTIVES)]} {ANIMALS[digest[1] % len(ANIMALS)]}"


@dataclass
class Member:
    callsign: str
    seen: float
    allowance: float = TAP_BURST
    refilled: float = 0.0
    taps: int = 0
    mission_taps: int = 0
    best: int = 0


class MissionControl:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._lock = threading.Lock()
        self._started = clock()
        self._crew = OrderedDict()
        self._runs = OrderedDict()
        self._scores = {}
        self._fuel = 0
        self._target = MIN_TARGET
        self._launches = 0
        self._launch_ends = None

    def state(self, crew_id):
        with self._lock:
            now = self._clock()
            member = self._check_in(crew_id, now)
            self._advance(now)
            return self._snapshot(member, now)

    def boost(self, crew_id, taps):
        with self._lock:
            now = self._clock()
            member = self._check_in(crew_id, now)
            self._advance(now)
            if self._launch_ends is None:
                self._add_fuel(member, taps, now)
            return self._snapshot(member, now)

    def start_run(self, crew_id):
        with self._lock:
            now = self._clock()
            self._check_in(crew_id, now)
            run_id = secrets.token_hex(8)
            self._runs[run_id] = (crew_id, now)
            if len(self._runs) > MAX_RUNS:
                self._runs.popitem(last=False)
            return run_id

    def finish_run(self, crew_id, run_id, score):
        """Record a score once. Return None if the run or score is not valid."""
        with self._lock:
            now = self._clock()
            owner, started = self._runs.get(run_id, (None, 0))
            if owner != crew_id:
                return None
            del self._runs[run_id]
            if score > (now - started) * POINTS_PER_SECOND + POINTS_GRACE:
                return None
            member = self._check_in(crew_id, now)
            member.best = max(member.best, score)
            self._scores[crew_id] = max(score, self._scores.get(crew_id, 0))
            ranked = sorted(self._scores.items(), key=lambda item: -item[1])
            self._scores = dict(ranked[:TOP_SCORES])
            return self._snapshot(member, now)

    def _check_in(self, crew_id, now):
        member = self._crew.get(crew_id)
        if member is None:
            member = Member(callsign_for(crew_id), now, refilled=now)
            self._crew[crew_id] = member
            if len(self._crew) > MAX_CREW:
                self._crew.popitem(last=False)
        member.seen = now
        self._crew.move_to_end(crew_id)
        return member

    def _advance(self, now):
        if self._launch_ends is not None and now >= self._launch_ends:
            self._launch_ends = None
            self._fuel = 0
            self._target = min(
                MAX_TARGET, max(MIN_TARGET, TARGET_PER_CREW * self._active(now))
            )
            for member in self._crew.values():
                member.mission_taps = 0

    def _add_fuel(self, member, taps, now):
        refill = (now - member.refilled) * TAPS_PER_SECOND
        member.allowance = min(TAP_BURST, member.allowance + refill)
        member.refilled = now
        accepted = min(taps, int(member.allowance), self._target - self._fuel)
        member.allowance -= accepted
        member.taps += accepted
        member.mission_taps += accepted
        self._fuel += accepted
        if self._fuel >= self._target:
            self._launches += 1
            self._launch_ends = now + LAUNCH_SECONDS

    def _active(self, now):
        return sum(now - member.seen <= ACTIVE_SECONDS for member in self._crew.values())

    def _snapshot(self, member, now):
        boosters = sorted(
            (m for m in self._crew.values() if m.mission_taps),
            key=lambda m: -m.mission_taps,
        )[:3]
        launching = self._launch_ends is not None
        return {
            "launching": launching,
            "launch_ends_in": round(self._launch_ends - now, 2) if launching else 0,
            "launches": self._launches,
            "fuel": self._fuel,
            "target": self._target,
            "crew": self._active(now),
            "uptime": int(now - self._started),
            "you": {"callsign": member.callsign, "taps": member.taps, "best": member.best},
            "boosters": [
                {"callsign": m.callsign, "taps": m.mission_taps} for m in boosters
            ],
            "scores": [
                {"callsign": callsign_for(crew_id), "score": score}
                for crew_id, score in self._scores.items()
            ],
        }
