-- SQL Server / Oracle-style source-aligned views for public-safe demo documentation.

CREATE VIEW analytics.vw_active_students AS
SELECT
    student_id,
    term_code,
    student_status,
    major,
    student_level,
    gpa,
    sap_status
FROM source.students
WHERE student_status = 'AS';

CREATE VIEW analytics.vw_enrollment_summary AS
SELECT
    student_id,
    term_code,
    COUNT(DISTINCT course_id) AS course_count
FROM source.enrollments
WHERE enrollment_status = 'ENROLLED'
GROUP BY student_id, term_code;

CREATE VIEW analytics.vw_canvas_score_summary AS
SELECT
    student_id,
    AVG(current_score) AS avg_canvas_score,
    MIN(current_score) AS min_canvas_score,
    MAX(current_score) AS max_canvas_score
FROM source.canvas_scores
GROUP BY student_id;
