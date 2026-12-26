# Metric Studio

Turn a business question into a dashboard and an editable Power BI project. The same measure definitions drive the browser, command line, reusable analyst skills and Power BI export. All demos use deterministic fictional data.

**Try it in one minute** with Python 3 from this directory. No build, API key or package installation is needed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [Metric Studio](http://127.0.0.1:8000). Ask **Show sales by segment for West in 2026**. The example has 471 matching orders and $580,642 revenue. Change the grouping, inspect the source rows, then choose **Export → Power BI project**. Extract the ZIP and open Dashboard.pbip on a Windows machine with Power BI Desktop. Select Refresh to populate the snapshot.

| Project | What to try | Implementation |
|---|---|---|
| Text to dashboard | Ask for profit by segment or orders by month. Select a KPI to redraw the charts. | [Planner and aggregation engine](dist/engine.mjs) |
| Power BI semantic model | Edit an alias, aggregation or display format and export an editable report with measures and an embedded snapshot. | [Power BI guide](powerbi/README.md) |
| Data quality and reconciliation | Open the quality demo, inspect five flagged records, then rank unusual rows. Compare the two example CSVs using OrderID. | [Checks](dist/data.mjs) · [Isolation Forest](dist/anomaly.mjs) |
| Analyst skills | Export a model as Markdown or load a matching definition. A separate reviewer skill guides release checks. | [Sales](skills/sales/SKILL.md) · [Rescue](skills/rescue/SKILL.md) · [Quality](skills/quality-review/SKILL.md) |
| Food rescue planner | Select Food rescue, ask for food saved by region in 2026, then open Plan deliveries. A separate scenario allocates 170 of 180 kg. | [Dispatch solver](rescue-planner/README.md) |

## How questions become numbers

1. A UTF-8 comma-separated file is parsed in memory. Use a header row, ISO calendar dates and plain decimals. The import limit is 5 MB, 20,000 rows and 60 columns. Values are trimmed. Empty cells become null. Text identifiers with leading zeros are preserved.
2. The model infers numeric measures, groupings, a candidate identifier and a calendar column. Review these suggestions, especially units, additive measures and keys. A percentage expects a fraction. USD is the currency format. Averages use contributing records. No row is automatically removed by quality checks.
3. The browser uses a constrained natural-language parser with alias matching and TF-IDF spelling suggestions. It supports one grouping, exact text categories, one optional year, and monthly trends. A date grouping means calendar month. The first requested measure drives the chart. Unsupported requests can be rejected. Inspect the selected grouping, filters and totals. Use the same exact casing for categories across sources to avoid Power BI collation differences.
4. The quality scan uses source-wide checks, including missing values, candidate key duplicates, dates, mixed types, and modified z-scores. A zero median absolute deviation flags nonmedian values for review. The optional local Isolation Forest uses 64 trees and up to 2,048 records per tree. It ranks complete numeric records for human review. Rankings are not confirmed errors.
5. Reconciliation needs unique, complete keys and compares exact parsed values. Use the separate [data quality observability toolkit](../data-quality-observability-toolkit/) for its Python contract checks. Metric Studio does not execute external YAML rules.

## Automation

Use Node.js 22 or newer, from this project directory.

```sh
node --test
node cli.mjs ask sales "Revenue by region in 2026" --skill skills/sales/SKILL.md --out sales.zip
node cli.mjs ask rescue "Food saved by source in 2026"
node cli.mjs skill examples/orders.csv > orders-skill.md
node cli.mjs ask examples/orders.csv "Revenue by region" --skill orders-skill.md
node cli.mjs check dirty --strict
node cli.mjs reconcile examples/orders.csv examples/target.csv OrderID --strict
node rescue-planner/allocate.mjs rescue-planner/example.json
```

The two strict examples intentionally exit with code 2. Strict checks and strict dashboard builds block on error-level findings. Strict reconciliation blocks on differences. Exit 1 indicates an input or execution error. Exports refuse to overwrite an existing file.

**Optional local LLM** — If you already run Ollama with a local text model, append `--ai MODEL_NAME` to an ask command. The adapter sends your question and field definitions to the loopback endpoint. It requests a rewrite, validates the returned structure and year, then passes the rewritten question to the same planner. Compare the printed interpretation with your original intent before relying on it. Model rewrites may omit a filter. Tests use a simulated response. The browser and standard CLI work independently of this integration.

## Data handling and verification

The browser processes imported files in memory. Switching sources or reloading clears edits. Save a skill file to keep measure settings. Import only trusted skills. Treat prompts, model metadata, examples, report snapshots and exports as potentially sensitive. The export includes underlying records, including columns outside the chart. No Power BI tenant permissions or row-level security are copied. There is no live database connection. Review exports before sharing and keep private data out of Git.

The test suite covers ambiguous aliases and filters, unsupported calculations, CSV edge cases, grouped totals, prior periods, skill round trips, CLI gates, ranking, allocation, model expressions and report bindings. Power BI Desktop rendering and the Power Query and DAX runtimes require a separate Windows check. See the [Power BI verification steps](powerbi/README.md).
