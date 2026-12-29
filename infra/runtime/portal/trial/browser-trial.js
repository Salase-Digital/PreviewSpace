// Browser trial of the preview finder. Needs Playwright with Chromium and a
// stack started with: portal-trial.sh --keep
// Usage: node browser-trial.js [screenshot-directory]
"use strict";

const { chromium } = require("playwright");
const path = require("path");

const HOST = "previewspace-salase.duckdns.org";
const BASE = `https://${HOST}:${process.env.TRIAL_PORT || 18443}`;
const PREVIEWS = "https://previews.previewspace-salase.duckdns.org";
const TEAM = "https://team.previewspace-salase.duckdns.org";
const PR_COMMIT = "32".repeat(20);
const STABLE_COMMIT = "1".repeat(40);
const INVALID = "Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.";
const screenshots = process.argv[2];
let failed = 0;

function check(label, actual, expected = true) {
  const passed = JSON.stringify(actual) === JSON.stringify(expected);
  if (!passed) failed += 1;
  console.log(`| ${label} | ${JSON.stringify(expected)} | ${JSON.stringify(actual)} | ${passed ? "PASS" : "FAIL"} |`);
}

const status = (page) => page.locator("#status").textContent();

async function find(page, number, expected) {
  await page.getByLabel("PR-nummer").fill(number);
  await page.getByLabel("PR-nummer").press("Enter");
  if (expected) await page.locator("#status", { hasText: expected }).waitFor({ timeout: 8000 }).catch(() => {});
  return status(page);
}

const resultHidden = (page) => page.locator("#result").isHidden();
const link = (page) => page.locator("#open-preview").getAttribute("href");

// The page shows its commit and its stylesheet has loaded.
async function appState(page) {
  return page.evaluate(() => ({
    commit: [...document.querySelectorAll("strong")].map((node) => node.textContent).find((text) => /^\d{40}$/.test(text)),
    css: [...document.styleSheets].some((sheet) => sheet.href && sheet.cssRules.length > 0),
  }));
}

async function newPage(browser, options = {}) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, ...options });
  await context.route(`${PREVIEWS}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    const response = await context.request.get(`${BASE}${pathname}${search}`, { maxRedirects: 0 });
    await route.fulfill({ response, headers: { ...response.headers(), "access-control-allow-origin": BASE } });
  });
  await context.route(`${TEAM}/**`, (route) => route.fulfill({ contentType: "text/html", body: "<title>Team fixture</title>" }));
  const page = await context.newPage();
  page.requests = [];
  page.responses = [];
  page.problems = [];
  page.on("request", (request) => page.requests.push(new URL(request.url()).pathname));
  page.on("response", (response) => page.responses.push(new URL(response.url()).pathname));
  page.on("pageerror", (error) => page.problems.push(error.message));
  page.on("console", (message) => /Content Security Policy/.test(message.text()) && page.problems.push(message.text()));
  await page.goto(`${BASE}/`);
  check("Cards start closed", await page.locator("details[open]").count(), 0);
  check("Team iframe starts unloaded", await page.locator("#team-form").getAttribute("src"), null);
  const teamLoaded = page.waitForRequest(`${TEAM}/`);
  await page.locator("#build-preview summary").press("Space");
  await teamLoaded;
  check("Team iframe loads when opened", await page.locator("#team-form").getAttribute("src"), `${TEAM}/`);
  await page.locator("#build-preview summary").press("Enter");
  await page.locator("#search-title").press("Enter");
  return page;
}

const healthRequests = (page) => page.requests.filter((item) => item.endsWith("/health"));
const shot = (page, name) => screenshots && page.screenshot({ path: path.join(screenshots, `${name}.png`), fullPage: true });

async function layout(browser, name, options) {
  const page = await newPage(browser, options);
  check(`${name}: title`, await page.locator("h1").textContent(), "PreviewSpace");
  check(`${name}: repository link`, await page.getByRole("link", { name: /GitHub/ }).getAttribute("href"), "https://github.com/Salase-Digital/PreviewSpace");
  check(`${name}: numeric keyboard`, await page.getByLabel("PR-nummer").getAttribute("inputmode"), "numeric");
  await shot(page, `${name}-start`);
  check(`${name}: active preview`, await find(page, "32", "Online"), "Online");
  check(`${name}: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await shot(page, `${name}-online`);
  check(`${name}: absent preview`, await find(page, "999998", "Geen actieve"), "Geen actieve preview");
  await shot(page, `${name}-missing`);
  const [demo] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Open voorbeeldapp" }).click()]);
  await demo.waitForURL(`${BASE}/demo/`);
  await demo.waitForLoadState();
  check(`${name}: demo app with CSS`, await appState(demo), { commit: STABLE_COMMIT, css: true });
  await demo.close();
  check(`${name}: page errors`, page.problems, []);
  await page.context().close();
}

async function finder(browser) {
  const page = await newPage(browser, { permissions: ["clipboard-read", "clipboard-write"] });

  for (const value of ["", "0", "032", "-1", "1e3", "3.2", "1000000", "32/../../demo", "abc"]) {
    check(`Invalid input "${value}"`, await find(page, value), INVALID);
  }
  check("Invalid input: health requests", healthRequests(page), []);

  check("Trimmed input", await find(page, "  32 ", "Online"), "Online");
  check("Trimmed input: request", healthRequests(page), ["/pr-32/health"]);
  check("Visible link", await page.getByLabel("Link naar de preview").inputValue(), `${BASE}/pr-32/`);

  await page.getByRole("button", { name: "Kopieer link" }).click();
  await page.locator("#copy-status", { hasText: "gekopieerd" }).waitFor();
  check("Copied link", await page.evaluate(() => navigator.clipboard.readText()), `${BASE}/pr-32/`);

  const [preview] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Open preview" }).click()]);
  await preview.waitForLoadState();
  check("Opened URL", preview.url(), `${BASE}/pr-32/`);
  check("Opened preview with CSS", await appState(preview), { commit: PR_COMMIT, css: true });
  await preview.close();

  check("Absent after online", await find(page, "999998", "Geen actieve"), "Geen actieve preview");
  check("Absent: old link gone", [await resultHidden(page), await link(page)], [true, null]);

  for (const [label, number] of [["HTTP 500", "900500"], ["Redirect to healthy page", "900302"], ["HTTP 200 with HTML", "900200"], ["Other JSON status", "900201"]]) {
    check(label, await find(page, number, "onbekend"), "Status onbekend");
    check(`${label}: no link`, await resultHidden(page));
  }
  // Playwright also lists the redirect target as a request, but the browser aborts it.
  check("Redirect not followed", page.responses.includes("/health"), false);

  check("Busy text", await find(page, "900002", "controleren"), "Preview controlerenâ€¦");
  await find(page, "999998", "Geen actieve");
  await page.waitForTimeout(2500);
  check("Slow result does not overwrite newer one", [await status(page), await resultHidden(page)], ["Geen actieve preview", true]);

  await find(page, "900002", "controleren");
  await page.getByLabel("PR-nummer").fill("90000");
  await page.waitForTimeout(2500);
  check("Editing cancels the search", [await status(page), await resultHidden(page)], ["", true]);

  const started = Date.now();
  check("Timeout", await find(page, "900012", "onbekend"), "Status onbekend");
  check("Timeout after about 5 seconds", Math.round((Date.now() - started) / 1000), 5);

  await page.context().setOffline(true);
  check("Offline", await find(page, "32", "onbekend"), "Status onbekend");
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Zoek preview" }).click();
  await page.locator("#status", { hasText: "Online" }).waitFor();
  check("Retry with button", await status(page), "Online");
  check("Finder: page errors", page.problems, []);
  await page.context().close();
}

async function deniedClipboard(browser) {
  const page = await newPage(browser);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await find(page, "32", "Online");
  await page.getByRole("button", { name: "Kopieer link" }).click();
  await page.locator("#copy-status", { hasText: "lukte niet" }).waitFor();
  check("Copy denied: link selected", await page.evaluate(() => getSelection().toString()), `${BASE}/pr-32/`);
  await page.context().close();
}

(async () => {
  const browser = await chromium.launch({
    args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1`, "--proxy-server=direct://"],
  });
  console.log("| Check | Expected | Actual | Result |\n| --- | --- | --- | --- |");
  await layout(browser, "laptop", { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
  await layout(browser, "phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await finder(browser);
  await deniedClipboard(browser);
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
