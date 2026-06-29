install:
	python -m pip install --upgrade pip
	pip install -r requirements.txt

test:
	pytest

demo-quality:
	python projects/data-quality-observability-toolkit/src/generate_demo_data.py
	python projects/data-quality-observability-toolkit/src/run_quality_scorecard.py

demo-student-platform:
	python projects/enterprise-student-data-platform/src/generate_sources.py
	python projects/enterprise-student-data-platform/src/build_student_mart.py
