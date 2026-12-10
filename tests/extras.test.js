import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { fixtureText, installPage } from "./helpers.js";
import { getViewMode, fetchSegmentsForSection, insightsTableToMarkdown } from "../src/extras.js";

function setMode({ info, pathname }) {
  document.body.innerHTML = info;
  window.history.replaceState({}, "", pathname);
}

describe("extras.js getViewMode()", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("consolidated when #company-info[data-consolidated=true] (authoritative)", () => {
    setMode({
      info: '<div id="company-info" data-consolidated="true"></div>',
      pathname: "/company/RELIANCE/consolidated/",
    });
    expect(getViewMode()).toBe("consolidated");
  });

  it("standalone when #company-info has no data-consolidated (bare canonical URL)", () => {
    setMode({
      info: '<div id="company-info"></div>',
      pathname: "/company/RELIANCE/",
    });
    expect(getViewMode()).toBe("standalone");
  });

  it("standalone element wins even if the URL is misleading", () => {
    setMode({
      info: '<div id="company-info"></div>',
      pathname: "/company/RELIANCE/consolidated/",
    });
    expect(getViewMode()).toBe("standalone");
  });

  it("falls back to /consolidated/ in the URL when #company-info is absent", () => {
    setMode({ info: "", pathname: "/company/RELIANCE/consolidated/" });
    expect(getViewMode()).toBe("consolidated");
    setMode({ info: "", pathname: "/company/RELIANCE/" });
    expect(getViewMode()).toBe("standalone");
  });

  it("agrees with the live fixtures' attributes and URLs", () => {
    installPage(fixtureText("reliance-consolidated.html"), "/company/RELIANCE/consolidated/");
    expect(getViewMode()).toBe("consolidated");
    installPage(fixtureText("reliance-standalone.html"), "/company/RELIANCE/");
    expect(getViewMode()).toBe("standalone");
  });
});

describe("extras.js premium placeholders", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("insightsTableToMarkdown omits the live masked (x,xxx) placeholder table", () => {
    installPage(fixtureText("reliance-consolidated.html"), "/company/RELIANCE/consolidated/");
    const table = document.querySelector("#insights table");
    expect(table).not.toBeNull();
    expect(insightsTableToMarkdown(table)).toBe("");
  });

  it("insightsTableToMarkdown still renders a real (unmasked) table", () => {
    document.body.innerHTML =
      "<table><tr><th>Metric</th><th>Mar 2026</th></tr>" +
      "<tr><td>Store Count</td><td>19,000</td></tr></table>";
    const md = insightsTableToMarkdown(document.querySelector("table"));
    expect(md).toContain("| Metric | Mar 2026 |");
    expect(md).toContain("| Store Count | 19,000 |");
  });

  it("insightsTableToMarkdown omits a table whose values are x,xxx masks", () => {
    document.body.innerHTML =
      "<table><tr><th>Metric</th><th>Mar 2026</th></tr>" +
      "<tr><td>Store Count</td><td>x,xxx</td></tr></table>";
    expect(insightsTableToMarkdown(document.querySelector("table"))).toBe("");
  });

  it("insightsTableToMarkdown still renders a table with a bare XX cell (separator masks only)", () => {
    document.body.innerHTML =
      "<table><tr><th>Metric</th><th>Mar 2026</th></tr>" +
      "<tr><td>Rating</td><td>XX</td></tr></table>";
    const md = insightsTableToMarkdown(document.querySelector("table"));
    expect(md).toContain("| Rating | XX |");
  });

  it("fetchSegmentsForSection omits the live premium segment fragment", async () => {
    const premiumHtml = fixtureText("segments-premium.html");
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, text: async () => premiumHtml }));
    vi.stubGlobal("fetch", fetchMock);

    const md = await fetchSegmentsForSection("2726", "consolidated", "quarters");

    expect(md).toBe("");
    expect(md).not.toContain("Oil to Chemicals");
    expect(md).not.toContain("upgrade to premium");
    expect(fetchMock.mock.calls.length).toBeGreaterThan(0);
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("consolidated=true");
    }
  });

  it("fetchSegmentsForSection sends consolidated=false in standalone mode and omits names-only rows", async () => {
    // Names-only segment shape without the premium phrase: segment names
    // in the first cell, no numeric values in any period cell.
    const namesOnlyHtml =
      "<table><thead><tr><th></th><th>Mar 2026</th></tr></thead>" +
      '<tbody data-segment-line="Sales"><tr><td>Widget Sales</td><td></td></tr></tbody></table>';
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => namesOnlyHtml,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const md = await fetchSegmentsForSection("2726", "standalone", "profit-loss");

    expect(md).toBe("");
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("consolidated=false");
    }
  });
});
