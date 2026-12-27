// The hangar: badges a visitor earned and the look of their own rocket.
import { $, el, load, save } from "./api.js";
import { FLAMES, LIVERIES } from "./models.js";
import { sound } from "./sound.js";

const BADGES = {
  launch: { name: "Liftoff", text: "Be there when the tank is full", unlocks: ["livery", "midnight"] },
  fuel: { name: "Fuel truck", text: "Add 50 fuel", unlocks: ["trail", "plasma"] },
  breaker: { name: "Pipeline breaker", text: "Break the pipeline in both ways", unlocks: ["livery", "hazard"] },
  quiz: { name: "Know-it-all", text: "Answer a quiz question right", unlocks: ["livery", "bubblegum"] },
  podium: { name: "Podium", text: "Finish a quiz in the top three", unlocks: ["trail", "love"] },
  runner: { name: "Reached staging", text: "Fly 1,800 m in Warp Runner", unlocks: ["livery", "chrome"] },
  streak: { name: "Exterminator", text: "Score 5,000 in Bug Blaster", unlocks: ["trail", "toxic"] },
  boss: { name: "Boss closed", text: "Beat a boss in Bug Blaster", unlocks: ["livery", "gold"] },
};

export function createPilot(theme, toast, onPaint) {
  const pilot = { earned: [], livery: "classic", trail: "fire", ...load("pilot", {}) };
  if (!LIVERIES[pilot.livery]) pilot.livery = "classic";
  if (!FLAMES[pilot.trail]) pilot.trail = "fire";

  const keyOf = (type, name) => Object.keys(BADGES).find((id) => BADGES[id].unlocks[0] === type && BADGES[id].unlocks[1] === name);

  function swatches(list, type, options, paint) {
    list.replaceChildren(...Object.entries(options).map(([name, option]) => {
      const key = keyOf(type, name);
      const locked = key && !pilot.earned.includes(key);
      const chip = el("i", {});
      chip.style.background = paint(option);
      const button = el("button", { type: "button", disabled: locked, title: locked ? `Earn “${BADGES[key].name}” to unlock` : "" },
        chip, el("span", { textContent: option.name }), el("small", { textContent: locked ? BADGES[key].name : "" }));
      button.setAttribute("aria-pressed", pilot[type] === name);
      button.addEventListener("click", () => {
        pilot[type] = name;
        save("pilot", pilot);
        sound.power();
        render();
        onPaint(pilot);
      });
      return button;
    }));
  }

  function render() {
    swatches($("liveries"), "livery", LIVERIES, (o) => `linear-gradient(135deg, ${o.hull} 50%, ${o.trim === "theme" ? theme.accent2 : o.trim} 50%)`);
    swatches($("trails"), "trail", FLAMES, (o) => `linear-gradient(${o.colors.join(", ")})`);
    $("badges").replaceChildren(...Object.entries(BADGES).map(([id, badge]) =>
      el("li", { className: pilot.earned.includes(id) ? "earned" : "" }, el("b", { textContent: badge.name }), el("span", { textContent: badge.text }))));
  }

  render();
  onPaint(pilot);
  return {
    get livery() { return pilot.livery; },
    get trail() { return pilot.trail; },
    earn(id) {
      if (pilot.earned.includes(id)) return;
      pilot.earned.push(id);
      save("pilot", pilot);
      const [type, name] = BADGES[id].unlocks;
      const prize = type === "livery" ? `${LIVERIES[name].name} paint` : `${FLAMES[name].name} flame`;
      toast(`Badge earned: ${BADGES[id].name}. ${prize} is waiting in the hangar.`, "Open hangar", () => { location.hash = "hangar"; });
      sound.right();
      render();
    },
  };
}
