# Screener AI Context Exporter

A Chrome extension for screener.in. It reads the structured financials
already rendered on a company page (Key Ratios overview, Quarters, P&L,
Balance Sheet, Cash Flow, Ratios, Peer Comparison) plus the line-item
breakdowns behind
the page's "+"-expandable rows (Sales+, Expenses+, Borrowings+, etc.) and
other lazily-loaded widgets (Product/Geographical Segments, Related Party
Transactions, Corporate Actions, Company Insights), and turns all of it into
one Markdown document you can paste into Screener AI as context. Company
Insights is Screener's own beta, AI-extracted KPI section — included
(without its per-cell source citations, to keep the document compact) since
it's far cheaper to read here than to have the harness re-derive the same
numbers from source documents via its own PDF tools.

## Why

Screener AI's chat harness has tools to read PDFs (annual reports, concalls,
credit ratings, announcements) but no tool to read Screener's own structured
tables. Plain numeric questions ("3-year sales growth", "why did other income
spike") end up triggering expensive PDF-scanning tool calls (hundreds of
thousands of input tokens, ₹10s per question) to reconstruct numbers that are
already sitting on the page you're looking at. Pasting this extension's
Markdown output as a prefix to your question gives the AI exact figures up
front, so it only needs to spend tokens/tool calls on genuinely qualitative
or narrative questions.

Not in scope: Documents, Announcements, Annual Reports, Credit Ratings,
Concalls (Screener AI already has direct tool access to those), and the
"Trades" widget next to Shareholding Pattern (not investigated yet).

## Install (unpacked, for now)

1. `npm install`
2. `npm run build` (bundles `src/content.js` into `dist/content.js`)
3. Chrome → `chrome://extensions` → enable Developer Mode → **Load unpacked**
   → select this folder.
4. Open any `https://www.screener.in/company/<TICKER>/...` page. Two buttons
   appear bottom-right: **Copy AI context (.md)** and **Download .md**.

Install on Android (Quetta, etc.) using the same unpacked method above.
Both consolidated (`/company/<TICKER>/consolidated/`) and standalone
(bare `/company/<TICKER>/`) pages are supported; the extension follows
the mode of the page you are on, so breakdowns are never fetched in the
wrong mode. Premium-gated placeholder widgets (e.g. segment results or
blurred `x,xxx` insights shown to anonymous sessions) are omitted from
the export instead of being included as placeholder noise.

## Development

- `npm run build` — bundle `src/content.js` into `dist/content.js`
- `npm test` — offline fixture tests (vitest + jsdom, real captured
  RELIANCE pages under `tests/fixtures/live/`)
- `npm run test:live` — live Screener.in contract tests; fetched fresh,
  zero skips, fails loudly on contract drift
- `npm run lint`, `npm run format:check`, `npm run lint:md`,
  `npm run package` — lint, format check, docs lint, and the
  manifest-derived Web Store zip in `release/`

Agents: start with `AGENTS.md`, then `context/MAP.md`,
`context/CONVENTIONS.md`, and `context/DECISIONS.md`.
