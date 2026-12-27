// Started by trigger-trial.sh.
"use strict";

const { chromium } = require("playwright");
const path = require("path");

const BASE = "http://127.0.0.1:18090";
const screenshots = process.argv[2];
let failed = 0;

function check(label, actual, expected) {
  const passed = JSON.stringify(actual) === JSON.stringify(expected);
  if (!passed) failed += 1;
  console.log(`| ${label} | ${JSON.stringify(expected)} | ${JSON.stringify(actual)} | ${passed ? "PASS" : "FAIL"} |`);
}

const text = (page, id) => page.locator(id).textContent();
const linkHidden = (page) => page.locator("#result").isHidden();
const shot = (page, name) => screenshots && page.screenshot({ path: path.join(screenshots, `${name}.png`), fullPage: true });

async function start(page, number) {
  await page.getByLabel("PR-nummer").fill(number);
  await page.getByLabel("PR-nummer").press("Enter");
}

const reach = (page, state, timeout = 40000) =>
  page.locator(`#status[data-state="${state}"]`).waitFor({ timeout }).catch(() => {});

(async () => {
  const browser = await chromium.launch({ args: ["--proxy-server=direct://"] });
  console.log("| Check | Expected | Actual | Result |\n| --- | --- | --- | --- |");

  const anonymous = await browser.newPage();
  check("No login", (await anonymous.goto(BASE)).status(), 401);

  const context = await browser.newContext({
    httpCredentials: { username: "trial", password: process.env.TRIAL_PASSWORD },
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const posts = [];
  page.on("request", (request) => request.method() === "POST" && posts.push(request.url()));
  await page.goto(BASE);

  await start(page, "036");
  check("Invalid number", [await text(page, "#status"), posts.length], ["Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.", 0]);
  await start(page, "99");
  await page.locator("#status", { hasText: "Niet gestart" }).waitFor();
  check("PR not allowed", await text(page, "#detail"), "Voor deze PR mag geen preview gestart worden. Is de PR open en is het nummer juist?");

  await start(page, "36");
  await page.locator("#status", { hasText: "In wachtrij" }).waitFor();
  check("Queued, no link", await linkHidden(page), true);
  await reach(page, "building");
  check("Building", [await text(page, "#status"), await linkHidden(page)], ["Bezig", true]);
  await shot(page, "trigger-building");
  await reach(page, "verifying");
  check("Build done, old version still online", [await text(page, "#status"), await linkHidden(page)], ["Bezig", true]);
  await reach(page, "online");
  check("New commit online", [await text(page, "#status"), await linkHidden(page)], ["Online", false]);
  check("Link", await page.locator("#open-preview").getAttribute("href"), "http://preview:8080/pr-36/");
  await shot(page, "trigger-online");

  // PR 37 fails and PR 38 waits in the queue behind it.
  const other = await context.newPage();
  await other.goto(BASE);
  await start(page, "37");
  await reach(page, "building");
  await start(other, "38");
  await reach(page, "failed");
  check("Failed build", [await text(page, "#status"), await linkHidden(page)], ["Mislukt", true]);
  await shot(page, "trigger-failed");
  await reach(other, "failed", 90000);
  check("Success with old version", [await text(other, "#status"), (await text(other, "#detail")).includes("toont de nieuwe commit niet"), await linkHidden(other)], ["Mislukt", true, true]);

  await browser.close();
  process.exit(failed ? 1 : 0);
})();
