from pathlib import Path
import pandas as pd
import yaml

class DataQualityEngine:
    def __init__(self, contract_path: str):
        self.contract_path = Path(contract_path)
        self.contract = yaml.safe_load(self.contract_path.read_text(encoding="utf-8"))

    def validate(self, csv_path: str) -> pd.DataFrame:
        df = pd.read_csv(csv_path)
        results = []

        for column, rules in self.contract.get("columns", {}).items():
            if column not in df.columns:
                results.append(self._result(column, "exists", "FAIL", len(df), "Column missing"))
                continue

            if rules.get("nullable") is False:
                failures = int(df[column].isna().sum())
                results.append(self._result(column, "not_null", "PASS" if failures == 0 else "FAIL", failures))

            if rules.get("unique") is True:
                failures = int(df[column].duplicated().sum())
                results.append(self._result(column, "unique", "PASS" if failures == 0 else "FAIL", failures))

            if "accepted_values" in rules:
                accepted = set(rules["accepted_values"])
                failures = int((~df[column].isin(accepted)).sum())
                results.append(self._result(column, "accepted_values", "PASS" if failures == 0 else "FAIL", failures))

            if "min" in rules:
                failures = int((pd.to_numeric(df[column], errors="coerce") < rules["min"]).sum())
                results.append(self._result(column, "min_value", "PASS" if failures == 0 else "FAIL", failures))

            if "max" in rules:
                failures = int((pd.to_numeric(df[column], errors="coerce") > rules["max"]).sum())
                results.append(self._result(column, "max_value", "PASS" if failures == 0 else "FAIL", failures))

        return pd.DataFrame(results)

    @staticmethod
    def _result(column: str, check_name: str, status: str, failure_count: int, notes: str = "") -> dict:
        severity = "HIGH" if status == "FAIL" and check_name in {"exists", "not_null", "unique"} else "MEDIUM" if status == "FAIL" else "INFO"
        return {
            "column": column,
            "check_name": check_name,
            "status": status,
            "severity": severity,
            "failure_count": failure_count,
            "notes": notes,
        }

def quality_score(results: pd.DataFrame) -> float:
    if results.empty:
        return 0.0
    passed = (results["status"] == "PASS").sum()
    return round((passed / len(results)) * 100, 2)
