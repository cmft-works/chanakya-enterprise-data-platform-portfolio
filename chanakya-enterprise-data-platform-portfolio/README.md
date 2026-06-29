# Enterprise Data Platform Portfolio

Public-safe, synthetic-data portfolio built to demonstrate senior-level analytics engineering, BI engineering, governance, and cloud data platform skills.

This is not a toy dashboard repo. It is structured like a production data platform with ingestion, contracts, validation, orchestration, transformation, mart design, observability, infrastructure-as-code, and stakeholder-facing reporting artifacts.

## What This Shows

- SQL Server / Oracle-style source modeling
- Python validation and automation
- dbt-style dimensional modeling
- Snowflake warehouse design, streams, tasks, and governance
- Databricks PySpark medallion architecture
- Azure Data Factory pipeline design
- Airflow orchestration patterns
- AWS S3 + IAM + Terraform infrastructure patterns
- Source-to-target reconciliation
- Data quality rules, audit evidence, and lineage documentation
- Power BI semantic model notes and DAX measures
- CI/CD with automated Python tests

## Portfolio Projects

### 1. Enterprise Student Data Platform
A higher-education data platform using synthetic Banner, Canvas, housing, financial aid, bursar, and advising-style datasets. Includes bronze/silver/gold patterns, SQL marts, dbt models, Snowflake objects, Databricks notebook, and Azure Data Factory pipeline JSON.

### 2. Data Quality & Reconciliation Observability Toolkit
A reusable Python package for source-to-target reconciliation, data contracts, quality scoring, exception reports, and executive-ready audit summaries.

### 3. H1B Job Intelligence Extension
A Chrome extension prototype that analyzes visible job description text for sponsorship and work-authorization signals. Designed as a responsible job-seeker productivity tool, not an auto-apply bot.

## Recruiter / Hiring Manager Signal

This repo proves the following:
- I can design data platforms, not only write queries.
- I understand production data controls: contracts, reconciliation, lineage, QA, alerts, and audit evidence.
- I can convert messy operational data into trusted leadership reporting.
- I can work across business users, BI, data engineering, governance, and cloud teams.
- I build reusable systems, not one-off scripts.

## Quick Start

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
```

Run the main demos:

```bash
python projects/data-quality-observability-toolkit/src/generate_demo_data.py
python projects/data-quality-observability-toolkit/src/run_quality_scorecard.py
python projects/enterprise-student-data-platform/src/build_student_mart.py
```

## Safe Data Notice

All datasets are synthetic. No employer, student, customer, private, or confidential data is included.
