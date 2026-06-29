from pathlib import Path
import pandas as pd

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / "data"
OUTPUT = BASE / "outputs"
OUTPUT.mkdir(exist_ok=True)

def reconcile(source_csv, target_csv, key, compare_columns):
    source = pd.read_csv(source_csv).astype({key: str})
    target = pd.read_csv(target_csv).astype({key: str})

    source_keys = set(source[key])
    target_keys = set(target[key])

    missing = source[~source[key].isin(target_keys)]
    extra = target[~target[key].isin(source_keys)]

    source_idx = source[source[key].isin(target_keys)].set_index(key)
    target_idx = target[target[key].isin(source_keys)].set_index(key)

    mismatches = []
    for record_key in sorted(source_keys.intersection(target_keys)):
        for col in compare_columns:
            left = source_idx.loc[record_key, col]
            right = target_idx.loc[record_key, col]
            if str(left) != str(right):
                mismatches.append({
                    key: record_key,
                    "column": col,
                    "source_value": left,
                    "target_value": right,
                })

    pd.DataFrame(mismatches).to_csv(OUTPUT / "field_mismatches.csv", index=False)
    missing.to_csv(OUTPUT / "missing_in_target.csv", index=False)
    extra.to_csv(OUTPUT / "extra_in_target.csv", index=False)

    summary = pd.DataFrame([{
        "source_rows": len(source),
        "target_rows": len(target),
        "missing_in_target": len(missing),
        "extra_in_target": len(extra),
        "field_mismatches": len(mismatches),
    }])
    summary.to_csv(OUTPUT / "reconciliation_summary.csv", index=False)
    return summary

def main():
    summary = reconcile(
        DATA / "customers_source.csv",
        DATA / "customers_target.csv",
        "customer_id",
        ["email", "status", "balance"],
    )
    print(summary.to_string(index=False))

if __name__ == "__main__":
    main()
