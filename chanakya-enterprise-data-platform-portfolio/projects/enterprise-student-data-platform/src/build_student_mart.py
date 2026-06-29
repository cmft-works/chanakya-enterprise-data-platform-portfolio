from pathlib import Path
import pandas as pd

BASE = Path(__file__).resolve().parents[1]
LANDING = BASE / "data" / "landing"
OUTPUT = BASE / "outputs"
OUTPUT.mkdir(exist_ok=True)

def read(name):
    return pd.read_csv(LANDING / name)

def main():
    students = read("students.csv")
    enrollments = read("enrollments.csv")
    scores = read("canvas_scores.csv")
    holds = read("holds.csv")
    aid = read("financial_aid.csv")
    housing = read("housing.csv")

    active = students[students["student_status"] == "AS"].copy()

    course_counts = enrollments.groupby("student_id")["course_id"].nunique().reset_index(name="course_count")
    avg_scores = scores.groupby("student_id")["current_score"].mean().reset_index(name="avg_canvas_score")
    active_holds = holds[holds["hold_status"] == "ACTIVE"].groupby("student_id").size().reset_index(name="active_hold_count")
    aid_total = aid[aid["aid_status"].isin(["ACCEPTED", "DISBURSED"])].groupby("student_id")["aid_amount"].sum().reset_index(name="accepted_disbursed_aid")
    housing_current = housing.sort_values(["student_id", "housing_status"]).drop_duplicates("student_id")[["student_id", "housing_status", "building"]]

    mart = (
        active[["student_id", "term_code", "major", "student_level", "gpa", "sap_status"]]
        .merge(course_counts, on="student_id", how="left")
        .merge(avg_scores, on="student_id", how="left")
        .merge(active_holds, on="student_id", how="left")
        .merge(aid_total, on="student_id", how="left")
        .merge(housing_current, on="student_id", how="left")
    )

    mart["course_count"] = mart["course_count"].fillna(0).astype(int)
    mart["active_hold_count"] = mart["active_hold_count"].fillna(0).astype(int)
    mart["accepted_disbursed_aid"] = mart["accepted_disbursed_aid"].fillna(0)
    mart["avg_canvas_score"] = mart["avg_canvas_score"].round(2)
    mart["risk_band"] = mart.apply(classify_risk, axis=1)

    mart.to_csv(OUTPUT / "gold_student_success_mart.csv", index=False)
    print(f"Wrote {len(mart)} rows to {OUTPUT / 'gold_student_success_mart.csv'}")

def classify_risk(row):
    if row["active_hold_count"] > 0 or row["gpa"] < 2.2 or (pd.notna(row["avg_canvas_score"]) and row["avg_canvas_score"] < 65):
        return "HIGH"
    if row["sap_status"] in ["WARNING", "PROBATION"] or row["gpa"] < 2.7:
        return "MEDIUM"
    return "NORMAL"

if __name__ == "__main__":
    main()
