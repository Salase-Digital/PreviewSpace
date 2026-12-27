// Talks to the server. All URLs are relative to the page, so the same files work
// at the root and under a preview path such as /pr-12/.
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* Storage can be blocked; the visitor then starts fresh every visit. */ }
}

let crew = load("crew-id", "");
if (!/^[0-9a-f]{16}$/.test(crew)) {
  crew = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  save("crew-id", crew);
}

export async function call(path, body) {
  const options = body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ crew, ...body }),
  };
  const response = await fetch(body ? path : `${path}?crew=${crew}`, { ...options, signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
  return response.json();
}

export const $ = (id) => document.getElementById(id);

// Builds elements without innerHTML, so text from the server stays text.
export function el(tag, props = {}, ...children) {
  const { data, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  Object.assign(node.dataset, data);
  node.append(...children);
  return node;
}

export function ranking(list, rows, value, empty = "") {
  const next = rows.map((row) => el("li", {}, el("span", { textContent: row.callsign }), el("b", { textContent: value(row).toLocaleString("en") })));
  if (!next.length && empty) next.push(el("li", { className: "empty", textContent: empty }));
  list.replaceChildren(...next);
}
