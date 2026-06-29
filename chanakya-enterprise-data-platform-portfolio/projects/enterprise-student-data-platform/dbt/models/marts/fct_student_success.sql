WITH active_students AS (
    SELECT *
    FROM {{ ref('stg_students') }}
    WHERE student_status = 'AS'
),
score_summary AS (
    SELECT
        student_id,
        AVG(current_score) AS avg_canvas_score
    FROM {{ ref('stg_canvas_scores') }}
    GROUP BY student_id
)
SELECT
    active_students.student_id,
    active_students.term_code,
    active_students.major,
    active_students.student_level,
    active_students.gpa,
    active_students.sap_status,
    score_summary.avg_canvas_score,
    CASE
        WHEN active_students.gpa < 2.2 OR score_summary.avg_canvas_score < 65 THEN 'HIGH'
        WHEN active_students.gpa < 2.7 THEN 'MEDIUM'
        ELSE 'NORMAL'
    END AS risk_band
FROM active_students
LEFT JOIN score_summary
    ON active_students.student_id = score_summary.student_id
