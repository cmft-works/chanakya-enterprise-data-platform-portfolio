# Power BI export

Extract the ZIP into a short local path on Windows. Keep both folders and their hidden `.platform` files. Open `Dashboard.pbip` in a current Power BI Desktop installation with project and enhanced report support. Select **Home → Refresh** to load the embedded snapshot, then compare a card and a grouped row with the browser results. Save as PBIX in Desktop if you need a single binary file.

**The export contains data.** The model stores the supplied rows for the requested dimensions and measure inputs, including fields outside the visible chart. Base64 is reversible. Keep the archive and extracted files private if they contain confidential data. There are no credentials, row-level security rules or connections to an external source. Refresh reloads the same snapshot. Export again for new rows.

## How the project works

- The shortcut points to `Dashboard.Report`. Its relative binding points to `Dashboard.SemanticModel`.
- The model uses an import partition. Power Query decodes UTF-8 JSON, builds a typed table and exposes names through model metadata. DAX measures cover sum, average, row count and distinct nonblank count. Sanitized names and disambiguation protect expressions from untrusted headers.
- One editable PBIR page includes up to four KPI cards, a grouped chart and a breakdown table. Supply the optional `date` dimension for a monthly line chart and a derived `Calendar month` column. The selected measure appears first. This is a standard Power BI layout independent of the web app's chart styling. The exporter includes every group in the rows supplied by the caller.
- Numeric measure inputs use double precision. Other dimensions, including ISO dates, remain text. Power BI's text collation can merge case variants and cause different group counts. Normalize mixed-case keys before comparing totals.
- Each export receives fresh Fabric logical IDs. The project is a standalone snapshot. Retain existing IDs if deliberately updating an existing Fabric item through source control.

## Use from JavaScript

Import `powerBI` from [the exporter](../dist/powerbi.mjs) in Node 22+ or an HTTPS browser. The result is a map from relative path to UTF-8 text. Archive all entries together.

```js
const files = powerBI({
  title: 'Revenue by region',
  rows: [{ Region: 'East', Amount: 75 }, { Region: 'West', Amount: 100 }],
  dimensions: ['Region'],
  metrics: [{ id: 'sales', column: 'Amount', op: 'sum', label: 'Revenue', format: 'currency' }],
  primary: 'sales',
  group: 'Region'
})
```

Run `node --test test/powerbi.test.mjs` from the source root. The tests check bindings, generated expressions, edge cases and decoded data. During development a four-measure fixture also passed validation against Microsoft's published JSON schemas for the shortcut, platform metadata, report and model descriptors, pages and visuals. This excludes the TMSL database itself. Power BI Desktop rendering and DAX execution require separate Windows verification.

## Microsoft references

- [Desktop projects](https://learn.microsoft.com/power-bi/developer/projects/projects-overview)
- [Report definition](https://learn.microsoft.com/power-bi/developer/projects/projects-report)
- [Semantic model definition](https://learn.microsoft.com/power-bi/developer/projects/projects-dataset)
- [Power Query Table.FromRows](https://learn.microsoft.com/powerquery-m/table-fromrows)
