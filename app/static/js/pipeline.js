// Plays what the PreviewSpace pipeline does with a commit, in the 3D world and as a log.
import { $, el } from "./api.js";
import { sound } from "./sound.js";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export function createPipeline(universe, pilot) {
  const world = universe.pipeline;
  const broken = new Set();
  let run = 0;
  let live = true;

  async function play(name) {
    const mine = ++run;
    const buttons = document.querySelectorAll("#scenarios button");
    buttons.forEach((b) => { b.disabled = true; });
    $("log").replaceChildren();
    const say = async (text, status = "") => {
      const line = el("li", { className: status, textContent: text });
      $("log").append(line);
      $("log").scrollTop = $("log").scrollHeight;
      await wait(620);
    };
    // One station: fly there, work, and turn green or red.
    const station = async (index, lines, good) => {
      world.move(world.stops[index + 1], 0.9);
      await wait(900);
      world.gate(index, "busy");
      sound.count();
      for (const line of lines) await say(line);
      world.gate(index, good ? "good" : "bad");
      if (good) sound.power();
      else {
        universe.burstAt(world.where(), ["#ff4056", "#ffc84a", "#ffffff"]);
        world.hideCommit();
        sound.boom();
      }
    };

    if (name === "close") {
      await say("Pull request closed.");
      if (live) {
        await say("Stopping the container and removing its route.");
        world.preview(false);
        universe.burstAt(world.world(), ["#8fa5bb", "#ffffff"], 90, 5);
        sound.boom();
        live = false;
        await say("The address now answers 404. Preview is gone.", "good");
      } else await say("There is no preview left to remove. Running clean-up twice is safe.", "good");
      world.reset();
    } else {
      world.reset();
      world.move(world.stops[0], 0.8);
      await wait(500);
      await station(0, ["Commit pushed to the pull request."], true);
      if (name === "test") {
        await station(1, ["Jenkins checks out the commit.", "Running pytest."], false);
        await say("1 test failed. The pipeline stops here.", "bad");
        await say(live ? "The previous preview keeps running." : "No image, so no preview.", "good");
        broken.add(name);
      } else {
        await station(1, ["Jenkins checks out the commit.", "Running pytest: all tests passed."], true);
        await station(2, ["Building one Docker image for this commit.", "Image stored in GHCR."], true);
        if (name === "health") {
          await station(3, ["Starting the container next to the old one.", "Checking /health and the commit on the page."], false);
          await say("The app gives no good answer. Route restored, container removed.", "bad");
          await say(live ? "Visitors still see the previous version." : "There is no preview yet.", "good");
          broken.add(name);
        } else {
          await station(3, ["Starting the container next to the old one.", "Checking /health and the commit on the page."], true);
          world.move(world.stops[5], 0.7);
          await wait(700);
          world.hideCommit();
          world.preview(true);
          universe.burstAt(world.world(), ["#3dff9a", "#ffffff", "#36e2ff"], 140, 10);
          sound.arrive();
          live = true;
          await say("Preview is live at its own address.", "good");
        }
      }
    }
    if (broken.size === 2) pilot.earn("breaker");
    if (mine === run) buttons.forEach((b) => { b.disabled = false; });
  }

  $("scenarios").addEventListener("click", (event) => {
    const button = event.target.closest("[data-scenario]");
    if (button) play(button.dataset.scenario);
  });
}
