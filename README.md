# Explainable Ensemble Machine Learning for Air Quality Risk Prediction

**Course**: MCA IV Trimester, CHRIST (Deemed to be University)  
**Evaluation**: CIA 3 — "ML for Social Good Ensemble Challenge"  
**Mission**: Earth / Environment — Public Health Air Quality Risk Classification  

---

## Executive Summary & Social Good Motivation
Air pollution is a major environmental and public health hazard responsible for millions of premature deaths globally. Reliable classification of air-quality risk based on atmospheric pollutants ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$) empowers citizens, vulnerable groups (children, elderly, outdoor workers), municipal planners, and schools to make data-driven health decisions.

This project implements an end-to-end, leakage-safe, explainable ensemble machine learning system that classifies air quality risk according to Central Pollution Control Board (CPCB) India national standards. The project includes:
- A leakage-safe pipeline (target leakage prevention + train/val/test splitting before any imputation/transformations).
- 4 ML model architectures: Decision Tree Baseline, Random Forest Bagging, XGBoost Boosting, and a Stacking Ensemble with out-of-fold Logistic Regression meta-learner.
- Global and local SHAP (SHapley Additive exPlanations) explainability.
- A production-ready FastAPI backend and an interactive Vite + React single-page frontend.

---

## Dataset Overview & Citation

- **Dataset Name**: Air Quality Data in India (2015–2020)
- **Source**: Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change, Govt. of India.
- **Direct Raw Download URL**: `https://raw.githubusercontent.com/learning-monk/datasets/master/Indian_cities_daily_pollution_2015-2020.csv`
- **Size**: 29,531 rows, 17 columns (24,850 observations after removing unlabelled target records).
- **Target Variable**: `AQI_Bucket` mapped to 6 standard CPCB ordinal risk categories:
  1. **Good** ($0 - 50$)
  2. **Satisfactory** ($51 - 100$)
  3. **Moderate** ($101 - 200$)
  4. **Poor** ($201 - 300$)
  5. **Very Poor** ($301 - 400$)
  6. **Severe** ($401 - 500$)
- **Data Leakage Safeguard**: Continuous `AQI` score is deterministically computed from pollutant sub-indices. `AQI` is **explicitly excluded** from features $X$ so models learn to predict risk directly from raw chemical measurements.
- **License**: Public Domain (CC0 1.0 Universal) / Open Government Data License. Free of PII.

---

## Repository Structure

```
CIA3/
├── data/
│   ├── raw/                      # Downloaded city_day.csv
│   └── processed/                # Leakage-safe train.csv, val.csv, test.csv
├── notebooks/
│   └── AQI_Risk_Prediction.ipynb # Execution notebook for university evaluation
├── src/
│   ├── __init__.py
│   ├── config.py                 # Paths, random seed (42), feature names, CPCB mappings
│   ├── data_processing.py        # Automated dataset download, cleaning, EDA & splits
│   ├── feature_engineering.py    # Leakage-safe ColumnTransformer & domain features
│   ├── train.py                  # Training pipeline (Baseline, RF, XGBoost, Stacking)
│   ├── evaluate.py               # Test set evaluation, metrics JSON, confusion matrices
│   └── explain.py                # SHAP global summary & local waterfall explanations
├── models/                       # Saved model artifacts (.joblib)
├── results/
│   ├── figures/                  # EDA plots, model comparison chart, confusion matrices
│   ├── metrics/                  # Evaluation JSON & Markdown summary tables
│   └── explainability/           # SHAP summary & local synthetic waterfall plots
├── backend/
│   ├── main.py                   # FastAPI app (/predict, /schema, /health)
│   ├── schemas.py                # Pydantic request/response schemas
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx               # Main React container
│   │   ├── index.css             # Glassmorphism dark theme CSS
│   │   └── components/           # Form, RiskDisplay, ProbabilityChart, ShapVisualizer
│   ├── package.json
│   └── vite.config.js
├── requirements.txt
├── README.md
├── DATASET_LICENSE_NOTES.md
└── .gitignore
```

---

## Installation & Setup

### 1. Prerequisites
- Python 3.9+
- Node.js v18+ & npm

### 2. Python Environment Setup
```bash
# Clone or navigate to the project directory
cd CIA3

# Create and activate virtual environment (optional)
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cd ..
```

---

## Running the Pipeline (Data → Training → Evaluation → Explainability)

You can run the full end-to-end ML pipeline sequentially via CLI:

```bash
# Step 1: Data Wrangling, Cleaning, EDA Plots & Train/Val/Test Split
python -m src.data_processing

# Step 2: Model Training & Hyperparameter Tuning (Saved to models/)
python -m src.train

# Step 3: Model Evaluation on Untouched Test Set
python -m src.evaluate

# Step 4: SHAP Global & Local Explainability Generation
python -m src.explain
```

---

## Running the Live Interactive Demo

The application consists of a **FastAPI backend** and a **Vite + React frontend**.

### Step 1: Start FastAPI Backend Server
In Terminal 1 (from project root):
```bash
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Backend URL**: `http://localhost:8000`
- **Interactive Swagger Docs**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/health`
- **Dynamic Schema**: `http://localhost:8000/schema`

### Step 2: Start React Frontend Development Server
In Terminal 2 (navigate to `frontend/` directory):
```bash
cd frontend
npm run dev
```
- **Frontend URL**: `http://localhost:5173`

---

## Model Comparison & Evaluation Summary

All models were evaluated on the **untouched held-out test dataset** ($N = 3,728$ observations):

| Model Architecture | Test Accuracy | F1-Score (Macro) | F1-Score (Weighted) | Precision (Weighted) | Recall (Weighted) | Multi-Class ROC-AUC (OvR) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline (Decision Tree)** | 73.47% | 0.6152 | 0.7132 | 0.6971 | 0.7347 | 0.9142 |
| **Bagging (Random Forest)** | 81.33% | 0.7841 | 0.8113 | 0.8148 | 0.8133 | 0.9691 |
| **Boosting (XGBoost)** | 81.49% | 0.7884 | 0.8138 | 0.8160 | 0.8149 | **0.9708** |
| **Stacking Ensemble (Best)** | **81.71%** | **0.7876** | **0.8154** | **0.8179** | **81.71%** | 0.9700 |

### Key Observations
1. **Ensemble Outperformance**: The Heterogeneous Stacking Ensemble achieved the highest overall accuracy (**81.71%**), outperforming the baseline Decision Tree by **+8.24%**.
2. **ROC-AUC Excellence**: XGBoost and Stacking Ensembles achieved exceptionally high One-vs-Rest ROC-AUC scores ($\ge 0.97$), demonstrating robust multi-class probability calibration.

---

## SHAP Explainability Findings

1. **Global Drivers**: $PM_{2.5}$ (Fine Particulate Matter) and $PM_{10}$ (Coarse Particulate Matter) are the top primary atmospheric pollutants driving high risk category predictions, followed by $NO_2$ and $CO$.
2. **Domain Features**: The engineered ratio $PM_{ratio} = \frac{PM_{2.5}}{PM_{10}}$ provided strong signal for classifying aerosol composition.
3. **Local Synthetic Case Study**: For a synthetic winter smog input ($PM_{2.5} = 185 \mu g/m^3, PM_{10} = 290 \mu g/m^3, NO_2 = 75 \mu g/m^3$), the model predicted **Very Poor** risk (97.4% confidence), with local SHAP force values showing $PM_{2.5}$ contributing $+0.42$ to the log-odds prediction.

---

## Responsible AI & Public Health Ethics

1. **Geographic & Sensor Bias**: Monitoring stations are primarily located in urban metropolitan hubs. Predictions for rural areas may suffer from distribution shift.
2. **Asymmetric Error Costs**: False negatives (underpredicting air quality risk) expose vulnerable populations to dangerous pollutants. False positives cause economic disruption. The system prioritizes high recall on severe risk tiers.
3. **Operational Guardrails**: The system is strictly a decision-support and research prototype, **not** a replacement for official CPCB environmental stations or medical diagnosis.

---

## Academic Integrity Acknowledgements

- **Dataset**: CPCB National Air Quality Index Monitoring Dataset (2015–2020), Ministry of Environment, Forest and Climate Change, Govt. of India.
- **Libraries**: `scikit-learn`, `xgboost`, `shap`, `fastapi`, `uvicorn`, `pydantic`, `react`, `vite`.
- **Declaration**: This codebase was independently architected and implemented for CHRIST (Deemed to be University) MCA CIA 3. No copied notebook solutions were used.
