import { describe, it, expect, beforeEach } from "vitest";
import { tableToMarkdown, section, assembleDocument } from "../src/markdown.js";

describe("markdown.js", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("converts a table with a header separator after the first row", () => {
    document.body.innerHTML =
      "<table><tr><th>Line</th><th>Mar 2026</th></tr>" +
      "<tr><td>Sales</td><td>1,00,000</td></tr>" +
      "<tr><td>Profit</td><td>10,000</td></tr></table>";
    const md = tableToMarkdown(document.querySelector("table"));
    expect(md).toBe(
      "| Line | Mar 2026 |\n| --- | --- |\n| Sales | 1,00,000 |\n| Profit | 10,000 |",
    );
  });

  it("collapses whitespace inside cells", () => {
    document.body.innerHTML =
      "<table><tr><th>  A   B </th></tr><tr><td>\n  x\n  y </td></tr></table>";
    expect(tableToMarkdown(document.querySelector("table"))).toBe("| A B |\n| --- |\n| x y |");
  });

  it("returns empty string for a table with no rows", () => {
    document.body.innerHTML = "<table></table>";
    expect(tableToMarkdown(document.querySelector("table"))).toBe("");
  });

  it("section() returns empty for blank bodies and wraps non-blank ones", () => {
    expect(section("Title", "")).toBe("");
    expect(section("Title", "   ")).toBe("");
    expect(section("Title", "body")).toBe("## Title\n\nbody\n");
  });

  it("assembleDocument() prefixes the title and drops empty sections", () => {
    expect(assembleDocument("ACME Ltd", ["", "## A\n", null, "## B\n"])).toBe(
      "# ACME Ltd — Screener structured data\n\n## A\n\n## B\n",
    );
  });
});
