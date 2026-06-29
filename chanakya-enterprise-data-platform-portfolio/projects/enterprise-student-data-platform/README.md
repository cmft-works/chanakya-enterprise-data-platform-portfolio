# Enterprise Student Data Platform

A senior-level, public-safe data platform project inspired by higher-education analytics workflows.

## Business Problem

Student success, financial aid, advising, and leadership teams need daily trusted data from multiple operational systems. Raw data from SIS, LMS, housing, financial aid, and advising sources must be reconciled, standardized, modeled, and published for BI.

## Platform Capabilities

- Synthetic source generation for Banner/Canvas-style data
- Bronze/silver/gold modeling pattern
- SQL Server / Oracle-friendly DDL examples
- Snowflake warehouse, stream, task, masking-policy examples
- dbt project structure with staging and mart models
- Databricks PySpark medallion notebook
- Azure Data Factory pipeline JSON
- Airflow DAG for orchestration
- Power BI semantic-model notes and DAX measures
- Governance, lineage, and source-to-target mapping docs

## Run Local Demo

```bash
python src/generate_sources.py
python src/build_student_mart.py
```

Outputs are written to `outputs/`.

## What Makes This Senior

This project separates raw extraction, contract validation, mart modeling, orchestration, governance, and BI consumption. It is designed like a data product, not a one-off report.
