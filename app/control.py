"""Shared state of launches, games, quiz and reactions, kept in memory only.

There is no database: every preview container has its own crew, launches and
scores, and a new deployment starts clean. The app runs in one process with
several threads, so all access goes through one lock.
"""

import hashlib
import secrets
import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass

from app.quiz import Quiz

ACTIVE_SECONDS = 10
LAUNCH_SECONDS = 16
MIN_TARGET = 60
MAX_TARGET = 1500
TARGET_PER_CREW = 40
TAPS_PER_SECOND = 15
TAP_BURST = 30
MAX_CREW = 500
MAX_RUNS = 500
TOP_SCORES = 8
# Generous upper bound (points per second, head start) on what a real game can
# score; stops hand-made requests.
GAMES = {"blaster": (220, 500), "runner": (220, 500)}
REACTIONS = 6
REACTION_PAUSE = 0.25
REACTION_SECONDS = 4
MAX_REACTIONS = 40
MAX_NAMES = 14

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
    crew_id: str
    callsign: str
    joined: float
    seen: float
    allowance: float = TAP_BURST
    refilled: float = 0.0
    taps: int = 0
    mission_taps: int = 0
    reacted: float = 0.0


class MissionControl:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._lock = threading.Lock()
        self._started = clock()
        self._crew = OrderedDict()
        self._runs = OrderedDict()
        self._scores = {game: {} for game in GAMES}
        self._quiz = Quiz()
        self._reactions = deque(maxlen=MAX_REACTIONS)
        self._reaction_count = 0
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

    def react(self, crew_id, kind):
        with self._lock:
            now = self._clock()
            member = self._check_in(crew_id, now)
            self._advance(now)
            if now - member.reacted >= REACTION_PAUSE:
                member.reacted = now
                self._reaction_count += 1
                self._reactions.append((self._reaction_count, kind, now))
            return self._snapshot(member, now)

    def start_quiz(self, crew_id):
        with self._lock:
            now = self._clock()
            member = self._check_in(crew_id, now)
            self._advance(now)
            self._quiz.start(now)
            return self._snapshot(member, now)

    def answer_quiz(self, crew_id, index, choice):
        with self._lock:
            now = self._clock()
            member = self._check_in(crew_id, now)
            self._advance(now)
            self._quiz.answer(crew_id, index, choice, now)
            return self._snapshot(member, now)

    def start_run(self, crew_id, game):
        with self._lock:
            now = self._clock()
            self._check_in(crew_id, now)
            run_id = secrets.token_hex(8)
            self._runs[run_id] = (crew_id, game, now)
            if len(self._runs) > MAX_RUNS:
                self._runs.popitem(last=False)
            return run_id

    def finish_run(self, crew_id, run_id, score):
        """Record a score once. Return None if the run or score is not valid."""
        with self._lock:
            now = self._clock()
            owner, game, started = self._runs.get(run_id, (None, None, 0))
            if owner != crew_id:
                return None
            del self._runs[run_id]
            rate, head_start = GAMES[game]
            if score > (now - started) * rate + head_start:
                return None
            member = self._check_in(crew_id, now)
            scores = self._scores[game]
            scores[crew_id] = max(score, scores.get(crew_id, 0))
            ranked = sorted(scores.items(), key=lambda item: -item[1])
            self._scores[game] = dict(ranked[:TOP_SCORES])
            return self._snapshot(member, now)

    def _check_in(self, crew_id, now):
        member = self._crew.get(crew_id)
        if member is None:
            member = Member(crew_id, callsign_for(crew_id), now, now, refilled=now)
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

    def _names(self, now):
        """Callsigns of the crew that is here now, longest known first."""
        active = [m for m in self._crew.values() if now - m.seen <= ACTIVE_SECONDS]
        active.sort(key=lambda m: m.joined)
        return [m.callsign for m in active[:MAX_NAMES]]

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
            "you": {"callsign": member.callsign, "taps": member.taps},
            "names": self._names(now),
            "boosters": [
                {"callsign": m.callsign, "taps": m.mission_taps} for m in boosters
            ],
            "scores": {
                game: [
                    {"callsign": callsign_for(crew_id), "score": score}
                    for crew_id, score in scores.items()
                ]
                for game, scores in self._scores.items()
            },
            "quiz": self._quiz.snapshot(member.crew_id, now, callsign_for),
            "reactions": [
                [number, kind] for number, kind, at in self._reactions
                if now - at <= REACTION_SECONDS
            ],
        }
