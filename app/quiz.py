"""Live quiz about PreviewSpace. The caller holds the lock and passes the time.

There are no timers: the phase follows from the time since the start.
"""

import random

LOBBY_SECONDS = 15
ANSWER_SECONDS = 15
REVEAL_SECONDS = 6
PODIUM_SECONDS = 25
ROUNDS = 6
BASE_POINTS = 500
SPEED_POINTS = 500

# The first option is the right one; the order is shuffled at every start.
QUESTIONS = (
    ("What must pass before Jenkins may build an image?", ("The tests", "The coffee break", "The backup", "The firewall")),
    ("Which tool sends visitors to the right preview?", ("Traefik", "Terraform", "Grafana", "pytest")),
    ("Where are our Docker images stored?", ("GitHub Container Registry", "Google Drive", "A USB stick", "Discord")),
    ("What happens to a preview when its pull request closes?", ("It is removed", "It becomes production", "It gets a bigger server", "Nothing at all")),
    ("What runs under all our virtual machines?", ("Proxmox on a Lenovo laptop", "A rented mainframe", "Three Raspberry Pis", "Amazon Web Services")),
    ("Which tool shows our measurements as dashboards?", ("Grafana", "Ansible", "OpenVPN", "Flask")),
    ("How many approvals does a merge into main need?", ("Two", "None", "One", "Five")),
    ("What do we use Terraform for?", ("Creating virtual machines", "Drawing planets", "Writing tests", "Sending chat messages")),
    ("What do we use Ansible for?", ("Configuring the servers", "Playing music", "Reviewing code", "Making QR codes")),
    ("How does monitoring notice that a preview is down?", ("It requests the health page", "Somebody phones us", "The laptop beeps", "It reads the commit message")),
    ("How does the team reach the internal services from home?", ("Through OpenVPN", "By bus", "Through a public password", "They cannot")),
    ("Which framework serves this website?", ("Flask", "WordPress", "Excel", "Django")),
    ("Why do two previews never share scores?", ("Each has its own container", "They are shy", "Scores are secret", "The database forbids it")),
    ("What decides which planet you see here?", ("The commit", "The weather", "Your phone", "The time of day")),
)

ROUND_SECONDS = ANSWER_SECONDS + REVEAL_SECONDS


class Quiz:
    def __init__(self):
        self._started = None
        self._rounds = []
        self._answers = []

    def phase(self, now):
        """Return (phase, round index, seconds left in this phase)."""
        if self._started is None:
            return "idle", 0, 0
        elapsed = now - self._started
        if elapsed < LOBBY_SECONDS:
            return "lobby", 0, LOBBY_SECONDS - elapsed
        elapsed -= LOBBY_SECONDS
        index = int(elapsed // ROUND_SECONDS)
        if index < len(self._rounds):
            inside = elapsed - index * ROUND_SECONDS
            if inside < ANSWER_SECONDS:
                return "question", index, ANSWER_SECONDS - inside
            return "reveal", index, ROUND_SECONDS - inside
        left = len(self._rounds) * ROUND_SECONDS + PODIUM_SECONDS - elapsed
        if left > 0:
            return "podium", index - 1, left
        return "idle", 0, 0

    def start(self, now):
        if self.phase(now)[0] != "idle":
            return False
        self._started = now
        self._rounds = []
        for text, options in random.sample(QUESTIONS, ROUNDS):
            shuffled = random.sample(options, len(options))
            self._rounds.append((text, shuffled, shuffled.index(options[0])))
        self._answers = [{} for _ in self._rounds]
        return True

    def answer(self, crew_id, index, choice, now):
        """Only the first answer counts, and only while the question is open."""
        phase, current, left = self.phase(now)
        if phase != "question" or index != current or crew_id in self._answers[index]:
            return False
        points = 0
        if choice == self._rounds[index][2]:
            points = BASE_POINTS + round(SPEED_POINTS * left / ANSWER_SECONDS)
        self._answers[index][crew_id] = (choice, points)
        return True

    def snapshot(self, crew_id, now, name_of):
        phase, index, left = self.phase(now)
        state = {"phase": phase}
        if phase == "idle":
            return state
        state |= {"ends_in": round(left, 2), "round": index + 1, "rounds": len(self._rounds)}
        if phase == "lobby":
            return state

        text, options, correct = self._rounds[index]
        answers = self._answers[index]
        choice, points = answers.get(crew_id, (None, 0))
        state |= {"question": text, "options": options, "answered": len(answers), "choice": choice}
        # Points of the open question stay hidden, or they would give the answer away.
        closed = self._answers[:index] if phase == "question" else self._answers[:index + 1]
        if phase != "question":
            picks = [pick for pick, _ in answers.values()]
            state |= {
                "correct": correct,
                "points": points,
                "votes": [picks.count(option) for option in range(len(options))],
            }
        totals = {}
        for answered in closed:
            for player, (_, earned) in answered.items():
                totals[player] = totals.get(player, 0) + earned
        ranked = sorted(totals.items(), key=lambda item: -item[1])
        state["ranking"] = [
            {"callsign": name_of(player), "score": score} for player, score in ranked[:5]
        ]
        state["you"] = {
            "score": totals.get(crew_id, 0),
            "rank": 1 + sum(score > totals.get(crew_id, 0) for _, score in ranked),
            "players": len(ranked),
        }
        return state
