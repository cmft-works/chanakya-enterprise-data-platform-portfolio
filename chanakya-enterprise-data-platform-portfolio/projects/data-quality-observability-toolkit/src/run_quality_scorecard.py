from pathlib import Path
import pandas as pd
from quality_engine import DataQualityEngine, quality_score

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / "data"
OUTPUT = BASE / "outputs"
OUTPUT.mkdir(exist_ok=True)

def main():
    if not (DATA / "customers_source.csv").exists():
        from generate_demo_data import write_csv, source_rows, target_rows
        DATA.mkdir(exist_ok=True)
        write_csv(DATA / "customers_source.csv", source_rows)
        write_csv(DATA / "customers_target.csv", target_rows)

    engine = DataQualityEngine(BASE / "contracts" / "customer_contract.yml")
    results = engine.validate(DATA / "customers_source.csv")
    score = quality_score(results)

    results.to_csv(OUTPUT / "data_quality_results.csv", index=False)

    executive = pd.DataFrame([{
        "dataset": "customers_source",
        "quality_score": score,
        "total_checks": len(results),
        "failed_checks": int((results["status"] == "FAIL").sum()),
        "high_severity_failures": int(((results["status"] == "FAIL") & (results["severity"] == "HIGH")).sum()),
        "publish_decision": "APPROVED" if score >= 95 else "REVIEW_REQUIRED",
    }])
    executive.to_csv(OUTPUT / "executive_quality_scorecard.csv", index=False)

    print(executive.to_string(index=False))

if __name__ == "__main__":
    main()
