// The live quiz. The server decides the phase; this file only shows it.
import { $, el, ranking } from "./api.js";
import { sound } from "./sound.js";

export function createQuiz(send, pilot) {
  const root = $("quiz");
  let shown = "";
  let endsAt = 0;
  let length = 1;
  let state = { phase: "idle" };

  const actions = {
    start: () => send("api/quiz", {}),
    answer: (choice) => send("api/quiz/answer", { round: state.round, choice }),
  };

  function timer() {
    return el("div", { className: "timer" }, el("i", {}), el("b", {}));
  }

  function options(marks) {
    return el("div", { className: "answers" }, ...state.options.map((text, i) => {
      const button = el("button", { type: "button", className: `answer a${i}`, disabled: marks || state.choice !== null }, el("span", { textContent: text }));
      if (state.choice === i) button.classList.add("chosen");
      if (marks) {
        button.classList.add(i === state.correct ? "right" : "wrong");
        button.append(el("b", { textContent: state.votes[i] }));
      } else {
        button.addEventListener("click", () => {
          if (state.choice !== null) return;
          state.choice = i;
          sound.boost();
          root.querySelectorAll(".answer").forEach((b, n) => { b.disabled = true; b.classList.toggle("chosen", n === i); });
          actions.answer(i);
        });
      }
      return button;
    }));
  }

  function board(title) {
    const list = el("ol", { className: "ranking" });
    ranking(list, state.ranking, (row) => row.score, "Nobody has points yet.");
    return [el("h2", { textContent: title }), list];
  }

  const place = () => `You have ${state.you.score.toLocaleString("en")} points${state.you.score ? `, place ${state.you.rank}` : ""}.`;

  const pages = {
    idle: () => {
      const start = el("button", { type: "button", className: "action big", textContent: "Start a quiz for everyone" });
      start.addEventListener("click", actions.start);
      return [
        el("h1", { textContent: "How well do you know PreviewSpace?" }),
        el("p", { className: "lead", textContent: "Six questions on every phone at the same time. Right answers score, quick right answers score more." }),
        start,
      ];
    },
    lobby: () => [
      el("h1", { textContent: "Get ready" }),
      el("p", { className: "lead", textContent: `${state.rounds} questions, 15 seconds each. The quiz starts for everybody who is on this page.` }),
      timer(),
    ],
    question: () => [
      el("p", { className: "quiet", textContent: `Question ${state.round} of ${state.rounds}` }),
      el("h1", { className: "question", textContent: state.question }),
      timer(),
      options(false),
      el("p", { className: "quiet", id: "answered" }),
    ],
    reveal: () => {
      const verdict = state.choice === null ? "No answer this time" : state.choice === state.correct ? `Right, ${state.points} points` : "Not this one";
      return [
        el("p", { className: "quiet", textContent: state.question }),
        el("h1", { className: "question", textContent: verdict }),
        options(true),
        el("p", { className: "quiet", textContent: place() }),
      ];
    },
    podium: () => {
      const steps = [1, 0, 2].filter((i) => state.ranking[i]).map((i) => el("li", { className: `step${i + 1}` },
        el("span", { textContent: state.ranking[i].callsign }), el("b", { textContent: i + 1 }), el("small", { textContent: state.ranking[i].score.toLocaleString("en") })));
      return [
        el("h1", { textContent: state.ranking.length ? `${state.ranking[0].callsign} wins` : "That was the quiz" }),
        el("ol", { className: "podium" }, ...steps),
        el("p", { className: "quiet", textContent: place() }),
      ];
    },
  };

  function tick() {
    const left = Math.max(0, (endsAt - performance.now()) / 1000);
    const bar = root.querySelector(".timer i");
    if (bar) {
      bar.style.width = `${(left / length) * 100}%`;
      root.querySelector(".timer b").textContent = Math.ceil(left);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    get phase() { return state.phase; },
    render(next) {
      const mine = state.phase === "question" && next.phase === "question" && state.round === next.round ? state.choice : null;
      state = next;
      if (state.phase === "question") state.choice ??= mine;
      const key = `${state.phase}-${state.round}`;
      if (state.phase !== "idle") endsAt = performance.now() + state.ends_in * 1000;
      if (key !== shown) {
        const first = shown === "";
        shown = key;
        length = state.ends_in || 1;
        if (state.phase === "question" || state.phase === "lobby") length = 15;
        root.dataset.phase = state.phase;
        root.replaceChildren(...pages[state.phase]());
        if (state.phase === "reveal") {
          root.append(...board("Leading pilots"));
          if (state.choice === state.correct) { sound.right(); pilot.earn("quiz"); } else sound.wrong();
        }
        if (state.phase === "podium" && !first) {
          sound.arrive();
          if (state.you.score && state.you.rank <= 3) pilot.earn("podium");
        }
        if (state.phase === "question") sound.count();
      }
      const answered = $("answered");
      if (answered) answered.textContent = `${state.answered} ${state.answered === 1 ? "answer" : "answers"} in`;
    },
  };
}
