/**
 * Static, server-rendered sections of a screener.in company page.
 *
 * Selectors below were captured against a live company page (ITC,
 * consolidated view) on 2026-07-18. Screener does not publish a markup
 * contract, so if extraction silently returns empty sections after a
 * Screener redesign, re-inspect the live DOM and update the ids/selectors
 * here — this is expected maintenance, not a bug in the approach.
 */
import { tableToMarkdown, section } from "./markdown.js";
import { insightsTableToMarkdown } from "./extras.js";

function firstTable(containerId) {
  const el = document.getElementById(containerId);
  const table = el && el.querySelector("table");
  return table ? tableToMarkdown(table) : "";
}

export function companyTitle() {
  const h1 = document.querySelector("h1");
  return h1 ? h1.textContent.trim() : document.title;
}

/** Collapse whitespace Screener leaves inside an element's text. */
function collapsedText(el) {
  return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
}

function escapePipe(text) {
  return text.replace(/\|/g, "\\|");
}

/**
 * Overview ratio box. Live contract (verified on RELIANCE consolidated +
 * standalone, 2026-12-10): `#top-ratios` is a `<ul>` of `<li>` items,
 * each with a `span.name` and a `span.value` (the value inlines currency,
 * number(s), and unit, e.g. `₹ 17,29,120 Cr.` or `₹ 1,612 / 1,152`) —
 * it is NOT a `<table>`. Rendered here as a crisp two-column Markdown
 * key-value table (name + formatted value incl. unit). Falls back to a
 * table read only if a future markup revert reintroduces one.
 */
export function overviewRatios() {
  const el = document.getElementById("top-ratios");
  if (!el) return "";
  const items = Array.from(el.querySelectorAll("li"));
  const rows = [];
  for (const li of items) {
    const name = collapsedText(li.querySelector(".name"));
    const valueEl = li.querySelector(".value") || li.querySelector(".number");
    const value = collapsedText(valueEl);
    if (name && value) rows.push([name, value]);
  }
  if (rows.length > 0) {
    const lines = ["| Ratio | Value |", "| --- | --- |"];
    for (const [name, value] of rows) {
      lines.push(`| ${escapePipe(name)} | ${escapePipe(value)} |`);
    }
    return section("Key Ratios (overview)", lines.join("\n"));
  }
  return section("Key Ratios (overview)", firstTable("top-ratios"));
}

export function quarterlyResults() {
  return section("Quarterly Results", firstTable("quarters"));
}

export function profitAndLoss() {
  return section("Profit & Loss", firstTable("profit-loss"));
}

export function balanceSheet() {
  return section("Balance Sheet", firstTable("balance-sheet"));
}

export function cashFlow() {
  return section("Cash Flow", firstTable("cash-flow"));
}

export function ratios() {
  return section("Ratios", firstTable("ratios"));
}

export function shareholdingPattern() {
  return section("Shareholding Pattern (currently displayed view)", firstTable("shareholding"));
}

function firstInsightsTable(containerId) {
  const el = document.getElementById(containerId);
  const table = el && el.querySelector("table");
  return insightsTableToMarkdown(table);
}

/**
 * Company Insights — custom, non-standard KPIs (e.g. "FMCG Others Segment
 * EBITDA", "UNNATI eB2B Outlet Coverage") that Screener's own AI extracts
 * from a company's annual reports/presentations/concalls. Explicitly
 * labeled "In beta" and "Extracted by Screener AI" on the page itself —
 * lower confidence than the hard financial-statement sections, but far
 * cheaper to read here than to have the harness re-derive the same numbers
 * from the underlying documents via its PDF tools. The default (Yearly)
 * view is already server-rendered; the Quarterly view is a separate fetch,
 * see `extras.js`. Per-cell source citations (which doc/page a number came
 * from) are deliberately dropped — the section-level beta/unverified
 * disclaimer already covers that, and citing sources per cell would bloat
 * the document for little benefit.
 */
export function insightsYearly() {
  return section(
    "Company Insights — Yearly (Screener AI-extracted, beta; unverified — treat as a lead, not ground truth)",
    firstInsightsTable("insights"),
  );
}

export function peerComparison() {
  return section("Peer Comparison (currently displayed columns/rows)", firstTable("peers"));
}
