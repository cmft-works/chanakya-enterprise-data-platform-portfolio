# Data Quality & Reconciliation Observability Toolkit

Reusable Python toolkit for contract-based validation, source-to-target reconciliation, and data quality scorecards.

## Why It Matters

Enterprise analytics fails when dashboards are built on untrusted data. This toolkit creates evidence:
- What was checked?
- What failed?
- How severe was it?
- Which source or business owner should act?
- Can the data safely be published?

## Capabilities

- YAML-based data contracts
- Row-count checks
- Null checks
- Uniqueness checks
- Range checks
- Accepted-value checks
- Source-to-target missing/extra records
- Field-level mismatch reports
- Executive scorecard output

## Run

```bash
python src/generate_demo_data.py
python src/run_quality_scorecard.py
python src/reconcile_sources.py
```

## Hiring Signal

This project maps strongly to Data Analyst, BI Analyst, Data Governance Analyst, Analytics Engineer, Data Quality Analyst, and Business Analyst roles.
