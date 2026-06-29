# Power BI Semantic Model Notes

## Suggested Tables
- `dim_student`
- `fact_enrollment`
- `fact_canvas_score`
- `fact_financial_aid`
- `fact_hold`
- `mart_student_success`

## DAX Measures

```DAX
Active Students =
CALCULATE(
    DISTINCTCOUNT(mart_student_success[student_id]),
    mart_student_success[student_status] = "AS"
)

High Risk Students =
CALCULATE(
    DISTINCTCOUNT(mart_student_success[student_id]),
    mart_student_success[risk_band] = "HIGH"
)

High Risk Rate =
DIVIDE([High Risk Students], [Active Students])

Average Canvas Score =
AVERAGE(mart_student_success[avg_canvas_score])

Students With Holds =
CALCULATE(
    DISTINCTCOUNT(mart_student_success[student_id]),
    mart_student_success[active_hold_count] > 0
)
```

## Executive Story
This dashboard is designed to answer:
- Which students need intervention?
- Which majors or levels have elevated risk?
- How do holds, GPA, and course performance relate?
- Where should advising and financial aid teams focus first?
