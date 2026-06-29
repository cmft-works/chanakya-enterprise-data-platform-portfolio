from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def test_key_projects_exist():
    assert (ROOT / "projects" / "enterprise-student-data-platform").exists()
    assert (ROOT / "projects" / "data-quality-observability-toolkit").exists()
    assert (ROOT / "projects" / "h1b-job-intelligence-extension").exists()

def test_senior_artifacts_exist():
    assert (ROOT / "projects" / "enterprise-student-data-platform" / "dbt" / "dbt_project.yml").exists()
    assert (ROOT / "projects" / "enterprise-student-data-platform" / "snowflake" / "warehouse_and_governance.sql").exists()
    assert (ROOT / "projects" / "data-quality-observability-toolkit" / "terraform" / "aws_data_lake" / "main.tf").exists()
