import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { fixtureJson } from "./helpers.js";
import { getCompanyId, fetchSchedulesForSection } from "../src/schedules.js";

function installCompanyInfo({ consolidated, pathname }) {
  document.body.innerHTML = consolidated
    ? '<div id="company-info" data-company-id="2726" data-consolidated="true"></div>'
    : '<div id="company-info" data-company-id="2726"></div>';
  window.history.replaceState({}, "", pathname);
}

function mockFetchJson(handler) {
  const fetchMock = vi.fn(async (url) => handler(String(url)));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function jsonResponse(payload) {
  return { ok: true, status: 200, json: async () => payload };
}

describe("schedules.js", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("getCompanyId() reads [data-company-id] and returns null when absent", () => {
    document.body.innerHTML = '<div data-company-id="2726"></div>';
    expect(getCompanyId()).toBe("2726");
    document.body.innerHTML = "";
    expect(getCompanyId()).toBeNull();
  });

  it("consolidated mode appends &consolidated= and strips tooltips (no [object Object])", async () => {
    installCompanyInfo({ consolidated: true, pathname: "/company/RELIANCE/consolidated/" });
    const expenses = fixtureJson("schedules-expenses-consolidated.json");
    const fetchMock = mockFetchJson((url) =>
      url.includes("parent=Expenses") ? jsonResponse(expenses) : jsonResponse({}),
    );

    const md = await fetchSchedulesForSection("2726", "profit-loss");

    expect(md).toContain("## Expenses breakdown (annual)");
    expect(md).toContain("Material Cost %");
    expect(md).toContain("Employee Cost %");
    // Consolidated capture: Material Cost % Mar 2026 = 65%, TTM = 68%.
    expect(md).toContain("65%");
    expect(md).not.toContain("[object Object]");
    expect(md).not.toContain("tooltips");
    expect(md).not.toContain("isExpandable");
    const header = md.split("\n").find((line) => line.startsWith("| Line |"));
    expect(header).toBeDefined();
    expect(header.split("|")).toHaveLength(16);
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("&consolidated=");
    }
  });

  it("standalone mode (no data-consolidated, bare URL) never sends consolidated=", async () => {
    installCompanyInfo({ consolidated: false, pathname: "/company/RELIANCE/" });
    const expenses = fixtureJson("schedules-expenses-standalone.json");
    const fetchMock = mockFetchJson((url) =>
      url.includes("parent=Expenses") ? jsonResponse(expenses) : jsonResponse({}),
    );

    const md = await fetchSchedulesForSection("2726", "profit-loss");

    expect(md).toContain("Material Cost %");
    // Standalone capture: Material Cost % Mar 2026 = 75%, TTM = 76%.
    expect(md).toContain("75%");
    expect(md).not.toContain("[object Object]");
    expect(fetchMock.mock.calls.length).toBeGreaterThan(0);
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).not.toContain("consolidated=");
    }
  });

  it("falls back to the URL /consolidated/ segment when #company-info is absent", async () => {
    const fetchMock = mockFetchJson(() => jsonResponse({}));

    document.body.innerHTML = "";
    window.history.replaceState({}, "", "/company/RELIANCE/consolidated/");
    await fetchSchedulesForSection("2726", "balance-sheet");
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("&consolidated=");
    }

    fetchMock.mockClear();
    window.history.replaceState({}, "", "/company/RELIANCE/");
    await fetchSchedulesForSection("2726", "balance-sheet");
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).not.toContain("consolidated=");
    }
  });

  it("strips non-primitive metadata keys and unions periods across rows", async () => {
    installCompanyInfo({ consolidated: true, pathname: "/company/RELIANCE/consolidated/" });
    const payload = {
      RowA: {
        "Mar 2024": "1",
        tooltips: { "Mar 2024": "₹9 Cr" },
        meta: { note: "hidden" },
        isExpandable: "Company.showSchedule(this)",
      },
      RowB: { "Mar 2024": "2", "Mar 2025": "3", tooltips: { "Mar 2024": "₹10 Cr" } },
    };
    mockFetchJson((url) =>
      url.includes("parent=Expenses") ? jsonResponse(payload) : jsonResponse({}),
    );

    const md = await fetchSchedulesForSection("2726", "profit-loss");

    expect(md).not.toContain("[object Object]");
    expect(md).not.toContain("tooltips");
    expect(md).not.toContain("meta");
    expect(md).not.toContain("isExpandable");
    expect(md).toContain("| Line | Mar 2024 | Mar 2025 |");
    expect(md).toContain("| RowB | 2 | 3 |");
  });

  it("renders the Borrowings consolidated fixture", async () => {
    installCompanyInfo({ consolidated: true, pathname: "/company/RELIANCE/consolidated/" });
    const borrowings = fixtureJson("schedules-borrowings-consolidated.json");
    mockFetchJson((url) =>
      url.includes("parent=Borrowings") ? jsonResponse(borrowings) : jsonResponse({}),
    );

    const md = await fetchSchedulesForSection("2726", "balance-sheet");

    expect(md).toContain("## Borrowings breakdown");
    expect(md).toContain("Long term Borrowings");
    expect(md).toContain("270,751");
    expect(md).not.toContain("[object Object]");
  });

  it("fails soft (empty) when the endpoint errors", async () => {
    installCompanyInfo({ consolidated: false, pathname: "/company/RELIANCE/" });
    mockFetchJson(() => {
      throw new Error("network down");
    });
    expect(await fetchSchedulesForSection("2726", "profit-loss")).toBe("");
    expect(await fetchSchedulesForSection(null, "profit-loss")).toBe("");
  });
});
