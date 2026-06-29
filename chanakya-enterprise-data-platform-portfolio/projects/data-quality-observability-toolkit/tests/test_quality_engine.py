from pathlib import Path
import sys
import pandas as pd

PROJECT = Path(__file__).resolve().parents[1]
sys.path.append(str(PROJECT / "src"))

from quality_engine import DataQualityEngine, quality_score

def test_quality_engine_returns_score():
    from generate_demo_data import write_csv, source_rows

    data_path = PROJECT / "data" / "customers_source.csv"
    data_path.parent.mkdir(exist_ok=True)
    write_csv(data_path, source_rows)

    engine = DataQualityEngine(PROJECT / "contracts" / "customer_contract.yml")
    results = engine.validate(data_path)
    assert len(results) > 0
    assert quality_score(results) == 100.0
