# Data Quality Runbook

## Failure Types

| Failure | Severity | Action |
|---|---|---|
| Missing required column | High | Stop pipeline |
| Duplicate primary key | High | Stop pipeline |
| Null in required field | High | Stop or quarantine |
| Accepted value failure | Medium | Review mapping |
| Range failure | Medium | Review source logic |
| Row-count mismatch | High | Reconcile delivery |

## Operational Response

1. Review `executive_quality_scorecard.csv`.
2. Open failed checks in `data_quality_results.csv`.
3. Review source-to-target outputs.
4. Assign owner by source system.
5. Fix source logic, mapping rule, or transformation.
6. Rerun validation before publishing BI output.
