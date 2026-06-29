from __future__ import annotations

from datetime import datetime
from airflow import DAG
from airflow.operators.bash import BashOperator

with DAG(
    dag_id="student_success_daily_pipeline",
    start_date=datetime(2026, 1, 1),
    schedule="0 6 * * *",
    catchup=False,
    tags=["student-success", "data-quality", "portfolio"],
) as dag:

    extract_sources = BashOperator(
        task_id="extract_sources",
        bash_command="python projects/enterprise-student-data-platform/src/generate_sources.py",
    )

    validate_contracts = BashOperator(
        task_id="validate_contracts",
        bash_command="python projects/data-quality-observability-toolkit/src/run_quality_scorecard.py",
    )

    build_gold_mart = BashOperator(
        task_id="build_gold_mart",
        bash_command="python projects/enterprise-student-data-platform/src/build_student_mart.py",
    )

    extract_sources >> validate_contracts >> build_gold_mart
