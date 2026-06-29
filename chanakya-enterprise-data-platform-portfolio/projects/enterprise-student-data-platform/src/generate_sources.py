from pathlib import Path
import csv
import random

BASE = Path(__file__).resolve().parents[1]
LANDING = BASE / "data" / "landing"
LANDING.mkdir(parents=True, exist_ok=True)

random.seed(2026)

students = []
majors = ["Data Science", "Computer Science", "Business Analytics", "Accounting", "Biology", "Psychology"]
levels = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate"]

for i in range(1, 151):
    students.append({
        "student_id": f"V{i:06d}",
        "term_code": "202608",
        "student_status": random.choice(["AS", "AS", "AS", "IN"]),
        "major": random.choice(majors),
        "student_level": random.choice(levels),
        "gpa": round(random.uniform(1.8, 4.0), 2),
        "sap_status": random.choice(["GOOD", "WARNING", "PROBATION"]),
    })

def write_csv(name, rows):
    path = LANDING / name
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

write_csv("students.csv", students)

courses = [
    ("CIS101", "Intro to Information Systems"),
    ("DS300", "Applied Data Science"),
    ("BUS220", "Business Analytics"),
    ("MATH210", "Statistics"),
    ("ENG200", "Technical Writing"),
    ("FIN310", "Financial Management"),
]

enrollments, scores = [], []
for s in students:
    if s["student_status"] == "AS":
        for course_id, course_title in random.sample(courses, random.randint(2, 5)):
            enrollments.append({
                "student_id": s["student_id"],
                "term_code": "202608",
                "course_id": course_id,
                "course_title": course_title,
                "enrollment_status": "ENROLLED",
            })
            scores.append({
                "student_id": s["student_id"],
                "course_id": course_id,
                "current_score": round(random.uniform(45, 100), 2),
            })

write_csv("enrollments.csv", enrollments)
write_csv("canvas_scores.csv", scores)

holds = []
for s in random.sample(students, 45):
    holds.append({
        "student_id": s["student_id"],
        "hold_type": random.choice(["Financial", "Advising", "Immunization", "Conduct"]),
        "hold_status": random.choice(["ACTIVE", "RESOLVED"]),
    })
write_csv("holds.csv", holds)

aid = []
for s in students:
    if random.random() < 0.7:
        aid.append({
            "student_id": s["student_id"],
            "aid_year": "2627",
            "aid_type": random.choice(["GRANT", "LOAN", "SCHOLARSHIP", "WORK"]),
            "aid_status": random.choice(["OFFERED", "ACCEPTED", "DISBURSED", "CANCELLED"]),
            "aid_amount": round(random.uniform(500, 12000), 2),
        })
write_csv("financial_aid.csv", aid)

housing = []
for s in random.sample(students, 60):
    housing.append({
        "student_id": s["student_id"],
        "term_code": "202608",
        "housing_status": random.choice(["ASSIGNED", "WAITLISTED", "CANCELLED"]),
        "building": random.choice(["Honors Hall", "Gateway Hall", "University Apartments"]),
    })
write_csv("housing.csv", housing)

print(f"Generated source files in {LANDING}")
