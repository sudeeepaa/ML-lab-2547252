import os
from pathlib import Path

# Base Paths (Relative to project root)
BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
RAW_DATA_FILE = RAW_DATA_DIR / "city_day.csv"

TRAIN_DATA_FILE = PROCESSED_DATA_DIR / "train.csv"
VAL_DATA_FILE = PROCESSED_DATA_DIR / "val.csv"
TEST_DATA_FILE = PROCESSED_DATA_DIR / "test.csv"

MODELS_DIR = BASE_DIR / "models"
RESULTS_DIR = BASE_DIR / "results"
FIGURES_DIR = RESULTS_DIR / "figures"
METRICS_DIR = RESULTS_DIR / "metrics"
EXPLAINABILITY_DIR = RESULTS_DIR / "explainability"

# Ensure all output directories exist
for folder in [RAW_DATA_DIR, PROCESSED_DATA_DIR, MODELS_DIR, FIGURES_DIR, METRICS_DIR, EXPLAINABILITY_DIR]:
    folder.mkdir(parents=True, exist_ok=True)

# Dataset URL
DATASET_URL = "https://raw.githubusercontent.com/learning-monk/datasets/master/Indian_cities_daily_pollution_2015-2020.csv"

# Random Seed for Reproducibility
RANDOM_SEED = 42

# Column Definitions
TARGET_COL = "AQI_Bucket"
LEAKAGE_COL = "AQI"  # Continuous AQI score MUST be excluded to prevent data leakage

RAW_POLLUTANT_FEATURES = [
    "PM2.5", "PM10", "NO", "NO2", "NOx", "NH3", 
    "CO", "SO2", "O3", "Benzene", "Toluene", "Xylene"
]

PRIMARY_POLLUTANT_FEATURES = [
    "PM2.5", "PM10", "NO2", "SO2", "CO", "O3"
]

CATEGORICAL_METADATA_COLS = ["City"]

# CPCB Target Categories & Ordinal Mapping
CLASS_MAPPING = {
    "Good": 0,
    "Satisfactory": 1,
    "Moderate": 2,
    "Poor": 3,
    "Very Poor": 4,
    "Severe": 5
}

INVERSE_CLASS_MAPPING = {v: k for k, v in CLASS_MAPPING.items()}

CLASS_NAMES = ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"]

# CPCB AQI Breakpoints (for reference & health advisory mapping)
CPCB_AQI_BREAKPOINTS = {
    "Good": (0, 50, "#00E400", "Minimal health impact. Clean air for outdoor activities."),
    "Satisfactory": (51, 100, "#9CFF9C", "Minor breathing discomfort to sensitive people."),
    "Moderate": (101, 200, "#FFFF00", "Breathing discomfort to people with lungs, asthma, and heart diseases."),
    "Poor": (201, 300, "#FF7E00", "Breathing discomfort to most people on prolonged exposure."),
    "Very Poor": (301, 400, "#FF0000", "Respiratory illness on prolonged exposure; severe impact on sensitive groups."),
    "Severe": (401, 500, "#7E0023", "Affects healthy people and seriously impacts those with existing diseases.")
}
