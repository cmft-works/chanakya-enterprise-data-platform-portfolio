# Architecture Overview

## Senior Design Principles

1. **Contract-first ingestion**  
   Every dataset has expected columns, data types, nullable rules, uniqueness rules, and business checks.

2. **Medallion architecture**  
   Bronze captures raw source-aligned extracts. Silver standardizes and validates data. Gold creates BI-ready marts.

3. **Source-to-target reconciliation**  
   Row counts, key completeness, null checks, duplicate checks, and field-level mismatches are written as audit evidence.

4. **Separation of concerns**  
   Ingestion, validation, transformation, and reporting are separated so failures are easier to detect and recover.

5. **Governance by design**  
   PII classification, lineage, retention, and role-based access are documented as part of the data product.

## Reference Flow

Source Systems → Landing Zone → Bronze → Validation → Silver → dbt/Snowflake Models → Gold Marts → Power BI / Tableau / SSRS

## Platform Mapping

| Layer | Example Technology |
|---|---|
| Orchestration | Airflow, Azure Data Factory |
| Storage | AWS S3, Azure Data Lake, Snowflake stages |
| Processing | Python, SQL, Databricks PySpark |
| Modeling | dbt, SQL views, dimensional models |
| BI | Power BI, Tableau, SSRS |
| Governance | Data contracts, lineage docs, IAM/RBAC |
| CI/CD | GitHub Actions, pytest |
