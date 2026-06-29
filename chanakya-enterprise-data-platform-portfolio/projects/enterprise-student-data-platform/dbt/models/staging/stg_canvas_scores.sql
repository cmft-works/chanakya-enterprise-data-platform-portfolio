SELECT
    student_id,
    course_id,
    current_score
FROM {{ source('bronze', 'canvas_scores_raw') }}
WHERE current_score BETWEEN 0 AND 100
