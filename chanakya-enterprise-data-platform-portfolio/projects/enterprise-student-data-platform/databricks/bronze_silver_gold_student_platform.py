# Databricks notebook source
# MAGIC %md
# MAGIC # Bronze/Silver/Gold Student Analytics Pipeline
# MAGIC Public-safe PySpark pattern using synthetic higher-education data.

# COMMAND ----------

from pyspark.sql import functions as F

landing_path = "/mnt/student_analytics/landing"
bronze_path = "/mnt/student_analytics/bronze"
silver_path = "/mnt/student_analytics/silver"
gold_path = "/mnt/student_analytics/gold"

# COMMAND ----------

students_bronze = (
    spark.read.option("header", True)
    .csv(f"{landing_path}/students.csv")
    .withColumn("load_ts", F.current_timestamp())
)

students_bronze.write.mode("overwrite").format("delta").save(f"{bronze_path}/students")

# COMMAND ----------

students_silver = (
    students_bronze
    .filter(F.col("student_id").isNotNull())
    .filter(F.col("gpa").cast("double").between(0, 4))
    .withColumn("gpa", F.col("gpa").cast("double"))
)

students_silver.write.mode("overwrite").format("delta").save(f"{silver_path}/dim_student")

# COMMAND ----------

student_success_gold = (
    students_silver
    .filter(F.col("student_status") == "AS")
    .withColumn(
        "risk_band",
        F.when(F.col("gpa") < 2.2, F.lit("HIGH"))
         .when(F.col("gpa") < 2.7, F.lit("MEDIUM"))
         .otherwise(F.lit("NORMAL"))
    )
)

student_success_gold.write.mode("overwrite").format("delta").save(f"{gold_path}/student_success_mart")
