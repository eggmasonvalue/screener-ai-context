import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { installPage, SECTION_IDS } from "./helpers.js";
import { assembleDocument } from "../src/markdown.js";
import {
  companyTitle,
  overviewRatios,
  quarterlyResults,
  profitAndLoss,
  balanceSheet,
  cashFlow,
  ratios,
  shareholdingPattern,
  peerComparison,
  insightsYearly,
} from "../src/dom-sections.js";
import { fetchSchedulesForSection } from "../src/schedules.js";
import { fetchSegmentsForSection } from "../src/extras.js";

// Live contract tests: fetched fresh from screener.in on every run and
// FAIL LOUDLY on any drift (no skips, no catch-and-pass). Run with
// `npm run test:live` (weekly workflow); the offline `npm test` excludes
// this file. Requests are sequential and modest: 2 company pages,
// 2 raw schedule probes, 1 exporter pass per mode (4 parents each),
// and 1 segment pair in beforeAll/tests below.

const ORIGIN = "https://www.screener.in";
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const realFetch = globalThis.fetch;
const requestedUrls = [];

let consolidatedHtml;
let standaloneHtml;
let schedulesConsolidated;
let schedulesStandalone;

async function fetchLive(url) {
  const res = await realFetch(url, { headers: { "User-Agent": USER_AGENT } });
  expect(res.ok, `${url} returned HTTP ${res.status}`).toBe(true);
  return res;
}

function exportedMarkdown() {
  return assembleDocument(companyTitle(), [
    overviewRatios(),
    quarterlyResults(),
    profitAndLoss(),
    balanceSheet(),
    cashFlow(),
    insightsYearly(),
    shareholdingPattern(),
    ratios(),
    peerComparison(),
  ]);
}

describe("live Screener.in contract — RELIANCE", () => {
  beforeAll(async () => {
    expect(typeof realFetch, "global fetch is required for live tests").toBe("function");

    const consolRes = await fetchLive(`${ORIGIN}/company/RELIANCE/consolidated/`);
    consolidatedHtml = await consolRes.text();

    const standaloneRes = await fetchLive(`${ORIGIN}/company/RELIANCE/`);
    standaloneHtml = await standaloneRes.text();

    const consolSchedulesRes = await fetchLive(
      `${ORIGIN}/api/company/2726/schedules/?parent=Expenses&section=profit-loss&consolidated=`,
    );
    schedulesConsolidated = await consolSchedulesRes.json();

    const standaloneSchedulesRes = await fetchLive(
      `${ORIGIN}/api/company/2726/schedules/?parent=Expenses&section=profit-loss`,
    );
    schedulesStandalone = await standaloneSchedulesRes.json();

    // Let src/ fetchers (relative URLs) reach the live origin, recording
    // every URL so mode assertions can inspect the query parameters.
    vi.stubGlobal("fetch", async (url, opts = {}) => {
      const raw = String(url);
      const absolute = raw.startsWith("/") ? `${ORIGIN}${raw}` : raw;
      requestedUrls.push(absolute);
      const { headers, ...rest } = opts;
      delete rest.credentials;
      return realFetch(absolute, {
        ...rest,
        headers: { ...(headers || {}), "User-Agent": USER_AGENT },
      });
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("consolidated page: section ids with tables, [data-consolidated], #top-ratios <ul><li>", () => {
    const parsed = installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    for (const id of SECTION_IDS) {
      const el = parsed.getElementById(id);
      expect(el, `#${id} missing on consolidated page`).not.toBeNull();
      expect(el.querySelector("table"), `#${id} has no table`).not.toBeNull();
    }
    const info = parsed.getElementById("company-info");
    expect(info.getAttribute("data-consolidated"), "consolidated page must carry the attr").toBe(
      "true",
    );
    expect(info.getAttribute("data-company-id")).toBeTruthy();

    const top = parsed.getElementById("top-ratios");
    expect(top, "#top-ratios missing").not.toBeNull();
    expect(top.tagName).toBe("UL");
    const items = top.querySelectorAll("li");
    expect(items.length).toBeGreaterThanOrEqual(5);
    expect(top.textContent).toContain("Market Cap");
    expect(top.textContent).toContain("Stock P/E");
  });

  it("standalone page: bare URL serves no data-consolidated, same section ids", () => {
    const parsed = installPage(standaloneHtml, "/company/RELIANCE/");
    for (const id of SECTION_IDS) {
      expect(parsed.getElementById(id), `#${id} missing on standalone page`).not.toBeNull();
    }
    const info = parsed.getElementById("company-info");
    expect(info.hasAttribute("data-consolidated")).toBe(false);
    expect(info.getAttribute("data-company-id")).toBeTruthy();
    expect(
      parsed.getElementById("top-ratios").querySelectorAll("li").length,
    ).toBeGreaterThanOrEqual(5);
  });

  it("exported Markdown (consolidated) contains real figures and no placeholders", () => {
    installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    const md = exportedMarkdown();
    expect(md).toContain("Reliance Industries");
    expect(md).toContain("## Key Ratios (overview)");
    expect(md).toContain("Market Cap");
    expect(md).toMatch(/₹\s*[\d,]+/);
    expect(md).toContain("## Quarterly Results");
    expect(md).toMatch(/20\d\d/);
    expect(md).not.toContain("[object Object]");
    expect(md).not.toContain("x,xxx");
    expect(md).not.toMatch(/[xX]+(?:,[xX]+|\.[xX]+)/);
  });

  it("exported Markdown (standalone) also carries real overview figures", () => {
    installPage(standaloneHtml, "/company/RELIANCE/");
    const md = exportedMarkdown();
    expect(md).toContain("## Key Ratios (overview)");
    expect(md).toContain("| Stock P/E |");
    expect(md).toMatch(/₹\s*[\d,]+/);
    expect(md).not.toContain("[object Object]");
    expect(md).not.toContain("x,xxx");
  });

  it("schedules API returns 200 JSON with %-rows carrying tooltips; modes differ", () => {
    expect(schedulesConsolidated).toHaveProperty("Material Cost %");
    const consolRow = schedulesConsolidated["Material Cost %"];
    expect(typeof consolRow.tooltips).toBe("object");
    expect(Object.values(consolRow).some((v) => typeof v === "string" && v.endsWith("%"))).toBe(
      true,
    );
    expect(schedulesStandalone).toHaveProperty("Material Cost %");
    expect(schedulesStandalone["Material Cost %"]["Mar 2026"]).not.toBe(consolRow["Mar 2026"]);
  });

  it("schedule exporter fetches consolidated only on the consolidated page, with no [object Object]", async () => {
    installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    requestedUrls.length = 0;
    const consolMd = await fetchSchedulesForSection("2726", "profit-loss");
    expect(consolMd).toContain("Expenses breakdown");
    expect(consolMd).toContain("Material Cost %");
    expect(consolMd).not.toContain("[object Object]");
    expect(consolMd).not.toContain("tooltips");
    expect(requestedUrls.length).toBeGreaterThan(0);
    for (const url of requestedUrls) expect(url).toContain("&consolidated=");

    installPage(standaloneHtml, "/company/RELIANCE/");
    requestedUrls.length = 0;
    const standaloneMd = await fetchSchedulesForSection("2726", "profit-loss");
    expect(standaloneMd).toContain("Expenses breakdown");
    expect(standaloneMd).toContain("Material Cost %");
    expect(standaloneMd).not.toContain("[object Object]");
    expect(standaloneMd).not.toContain("x,xxx");
    expect(requestedUrls.length).toBeGreaterThan(0);
    for (const url of requestedUrls) expect(url).not.toContain("consolidated=");
  });

  it("anonymous segment responses are premium placeholders and are omitted, not exported", async () => {
    installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    const md = await fetchSegmentsForSection("2726", "consolidated", "quarters");
    expect(md).not.toContain("upgrade to premium");
    expect(md).not.toContain("[object Object]");
    // Anonymous (non-premium) session: the whole section must be omitted.
    expect(md).toBe("");
  });
});
