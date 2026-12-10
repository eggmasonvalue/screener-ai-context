import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "live");

export const SECTION_IDS = [
  "quarters",
  "profit-loss",
  "balance-sheet",
  "cash-flow",
  "ratios",
  "shareholding",
  "insights",
  "peers",
];

/** Read a captured live fixture (real Screener.in payload, see its provenance header). */
export function fixtureText(name) {
  return readFileSync(path.join(fixturesDir, name), "utf8");
}

/**
 * Parse a JSON fixture. Fixture files carry `//` provenance comment lines
 * (URL + capture date) which JSON.parse would reject, so strip leading
 * comment lines first; the remaining body is the verbatim live payload.
 */
export function fixtureJson(name) {
  const body = fixtureText(name)
    .split("\n")
    .filter((line) => !line.startsWith("//"))
    .join("\n");
  return JSON.parse(body);
}

/**
 * Install a captured/fetched company page into the jsdom document the
 * src/ readers operate on: the `<h1>` title plus `#company-info`,
 * `#top-ratios`, and every section element, at the given pathname.
 * Returns the DOMParser document the HTML was parsed into, for raw
 * contract assertions (ids, attributes, tag names) on the untouched page.
 */
export function installPage(html, pathname) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const pieces = [];
  const h1 = parsed.querySelector("h1");
  if (h1) pieces.push(h1.outerHTML);
  for (const id of ["company-info", "top-ratios", ...SECTION_IDS]) {
    const el = parsed.getElementById(id);
    if (el) pieces.push(el.outerHTML);
  }
  document.body.innerHTML = pieces.join("\n");
  window.history.replaceState({}, "", pathname);
  return parsed;
}
