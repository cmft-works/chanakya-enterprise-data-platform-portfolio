SELECT
    student_id,
    term_code,
    student_status,
    major,
    student_level,
    gpa,
    sap_status
FROM {{ source('bronze', 'students_raw') }}
WHERE student_id IS NOT NULL
