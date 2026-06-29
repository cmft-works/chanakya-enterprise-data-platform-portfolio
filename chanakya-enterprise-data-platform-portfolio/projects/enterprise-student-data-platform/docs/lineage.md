# Data Lineage

| Source | Bronze | Silver | Gold | BI Output |
|---|---|---|---|---|
| students.csv | students_raw | dim_student | mart_student_success | Student Overview |
| enrollments.csv | enrollments_raw | fact_enrollment | mart_student_success | Course Load |
| canvas_scores.csv | canvas_scores_raw | fact_canvas_score | mart_student_success | Academic Risk |
| holds.csv | holds_raw | fact_hold | mart_student_success | Holds KPI |
| financial_aid.csv | financial_aid_raw | fact_financial_aid | mart_student_success | Aid Review |
| housing.csv | housing_raw | dim_housing | mart_student_success | Housing Context |
