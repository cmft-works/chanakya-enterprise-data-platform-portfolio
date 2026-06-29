from pathlib import Path
import csv

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / "data"
DATA.mkdir(exist_ok=True)

source_rows = [
    {"customer_id": "1001", "email": "ava@example.com", "status": "ACTIVE", "balance": 120.50},
    {"customer_id": "1002", "email": "liam@example.com", "status": "ACTIVE", "balance": 0.00},
    {"customer_id": "1003", "email": "noah@example.com", "status": "INACTIVE", "balance": 45.75},
    {"customer_id": "1004", "email": "emma@example.com", "status": "ACTIVE", "balance": 300.00},
    {"customer_id": "1005", "email": "olivia@example.com", "status": "ACTIVE", "balance": 88.20},
]

target_rows = [
    {"customer_id": "1001", "email": "ava@example.com", "status": "ACTIVE", "balance": 120.50},
    {"customer_id": "1002", "email": "liam@example.com", "status": "ACTIVE", "balance": 0.00},
    {"customer_id": "1003", "email": "noah.davis@example.com", "status": "INACTIVE", "balance": 45.75},
    {"customer_id": "1005", "email": "olivia@example.com", "status": "ACTIVE", "balance": 99.20},
    {"customer_id": "1006", "email": "james@example.com", "status": "ACTIVE", "balance": 10.00},
]

def write_csv(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

write_csv(DATA / "customers_source.csv", source_rows)
write_csv(DATA / "customers_target.csv", target_rows)
print(f"Demo data generated in {DATA}")
