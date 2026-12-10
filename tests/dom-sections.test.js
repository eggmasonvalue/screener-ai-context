import { describe, it, expect } from "vitest";
import { fixtureText, installPage, SECTION_IDS } from "./helpers.js";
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

// Fixtures are the verbatim live RELIANCE pages captured 2026-12-10
// (provenance header in each file). Assertions pin values from those
// captures, so a deliberate fixture refresh must update them.

const consolidatedHtml = fixtureText("reliance-consolidated.html");
const standaloneHtml = fixtureText("reliance-standalone.html");

const sectionReaders = [
  ["## Quarterly Results", quarterlyResults],
  ["## Profit & Loss", profitAndLoss],
  ["## Balance Sheet", balanceSheet],
  ["## Cash Flow", cashFlow],
  ["## Ratios", ratios],
  ["## Shareholding Pattern", shareholdingPattern],
  ["## Peer Comparison", peerComparison],
];

describe("dom-sections.js against live RELIANCE fixtures", () => {
  it("consolidated page: every expected section id exists with a table", () => {
    const parsed = installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    for (const id of SECTION_IDS) {
      const el = parsed.getElementById(id);
      expect(el, `#${id} missing`).not.toBeNull();
      expect(el.querySelector("table"), `#${id} has no table`).not.toBeNull();
    }
    expect(companyTitle()).toContain("Reliance Industries");
  });

  it("consolidated page: #company-info carries data-consolidated=true and data-company-id", () => {
    const parsed = installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    const info = parsed.getElementById("company-info");
    expect(info.getAttribute("data-consolidated")).toBe("true");
    expect(info.getAttribute("data-company-id")).toBe("2726");
  });

  it("consolidated page: #top-ratios is a <ul> of <li> items, parsed into a key-value overview", () => {
    const parsed = installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    const top = parsed.getElementById("top-ratios");
    expect(top.tagName).toBe("UL");
    expect(top.querySelector("table")).toBeNull();
    expect(top.querySelectorAll("li")).toHaveLength(9);

    const md = overviewRatios();
    expect(md).toContain("## Key Ratios (overview)");
    expect(md).toContain("| Ratio | Value |");
    expect(md).toContain("| Market Cap | ₹ 17,29,120 Cr. |");
    expect(md).toContain("| Current Price | ₹ 1,278 |");
    expect(md).toContain("| High / Low | ₹ 1,612 / 1,152 |");
    expect(md).toContain("| Stock P/E | 21.0 |");
    expect(md).toContain("| Book Value | ₹ 698 |");
    expect(md).toContain("| Dividend Yield | 0.45 % |");
    expect(md).toContain("| ROCE | 10.3 % |");
    expect(md).toContain("| Face Value | ₹ 10.0 |");
  });

  it("consolidated page: all table sections render, insights placeholder is omitted", () => {
    installPage(consolidatedHtml, "/company/RELIANCE/consolidated/");
    for (const [heading, reader] of sectionReaders) {
      const md = reader();
      expect(md, heading).toContain(heading);
      expect(md).toContain("---");
    }
    expect(quarterlyResults()).toContain("Sep 2026");
    expect(profitAndLoss()).toContain("Mar 2026");
    // Live insights table is a premium-blurred placeholder (x,xxx masks).
    expect(insightsYearly()).toBe("");
  });

  it("standalone page: bare URL, no data-consolidated, overview values differ by mode", () => {
    const parsed = installPage(standaloneHtml, "/company/RELIANCE/");
    for (const id of SECTION_IDS) {
      expect(parsed.getElementById(id), `#${id} missing`).not.toBeNull();
    }
    const info = parsed.getElementById("company-info");
    expect(info.hasAttribute("data-consolidated")).toBe(false);
    expect(info.getAttribute("data-company-id")).toBe("2726");

    const top = parsed.getElementById("top-ratios");
    expect(top.tagName).toBe("UL");
    expect(top.querySelectorAll("li")).toHaveLength(9);

    const md = overviewRatios();
    expect(md).toContain("| Market Cap | ₹ 17,29,120 Cr. |");
    expect(md).toContain("| Stock P/E | 38.0 |");
    expect(md).toContain("| Book Value | ₹ 434 |");
    expect(md).toContain("| ROCE | 7.78 % |");
  });

  it("standalone page: all table sections render", () => {
    installPage(standaloneHtml, "/company/RELIANCE/");
    for (const [heading, reader] of sectionReaders) {
      expect(reader(), heading).toContain(heading);
    }
    expect(insightsYearly()).toBe("");
    expect(companyTitle()).toContain("Reliance Industries");
  });

  it("returns empty sections when the elements are absent", () => {
    document.body.innerHTML = "";
    expect(overviewRatios()).toBe("");
    expect(quarterlyResults()).toBe("");
    expect(insightsYearly()).toBe("");
  });
});
