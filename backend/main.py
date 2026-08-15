import os
import sys
from pathlib import Path

# Add project root to sys.path to allow src imports
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

import joblib
import numpy as np
import pandas as pd
import shap
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from src.config import (
    MODELS_DIR, CLASS_NAMES, CPCB_AQI_BREAKPOINTS
)
from backend.schemas import (
    PollutantInput, PredictionResponse, DynamicSchemaResponse,
    SchemaFieldInfo, FeatureShapImpact, HealthAdvisory
)

app = FastAPI(
    title="Air Quality Risk Prediction API",
    description="Explainable Ensemble ML System for Air Quality Risk Classification (CPCB India Standard)",
    version="1.0.0"
)

# Enable CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global artifacts container
artifacts = {}

@app.on_event("startup")
def load_models():
    """Load preprocessor, ensemble model, and SHAP explainer at startup."""
    print("Loading ML models and preprocessors into API memory...")
    try:
        prep_path = MODELS_DIR / "preprocessor.joblib"
        model_path = MODELS_DIR / "stacking_ensemble.joblib"
        xgb_path = MODELS_DIR / "boosting_xgboost.joblib"
        
        if not prep_path.exists() or not model_path.exists():
            raise FileNotFoundError("Model files not found in models/ directory. Run src/train.py first.")
            
        artifacts["preprocessor"] = joblib.load(prep_path)
        artifacts["ensemble_model"] = joblib.load(model_path)
        artifacts["xgb_model"] = joblib.load(xgb_path)
        
        # Build SHAP Explainer using XGBoost base model
        artifacts["shap_explainer"] = shap.TreeExplainer(artifacts["xgb_model"])
        print("API Startup complete! Models and SHAP explainer ready.")
    except Exception as e:
        print(f"Error loading models at startup: {e}")
        raise e

@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "models_loaded": "ensemble_model" in artifacts,
        "api_version": "1.0.0"
    }

@app.get("/schema", response_model=DynamicSchemaResponse, tags=["Schema"])
def get_dynamic_schema():
    """
    Returns the exact input fields, units, ranges, and defaults
    so the frontend can render form fields dynamically.
    """
    fields = [
        SchemaFieldInfo(
            field_name="PM2.5", display_name="PM2.5 (Fine Particulate)", unit="µg/m³",
            min_value=0.0, max_value=500.0, default_value=60.0, required=True,
            description="Fine particles < 2.5 micrometers. Major cause of respiratory risk."
        ),
        SchemaFieldInfo(
            field_name="PM10", display_name="PM10 (Coarse Particulate)", unit="µg/m³",
            min_value=0.0, max_value=800.0, default_value=110.0, required=True,
            description="Coarse inhalable particles < 10 micrometers."
        ),
        SchemaFieldInfo(
            field_name="NO2", display_name="NO2 (Nitrogen Dioxide)", unit="µg/m³",
            min_value=0.0, max_value=300.0, default_value=40.0, required=True,
            description="Gas from motor vehicles and thermal power stations."
        ),
        SchemaFieldInfo(
            field_name="SO2", display_name="SO2 (Sulfur Dioxide)", unit="µg/m³",
            min_value=0.0, max_value=200.0, default_value=15.0, required=True,
            description="Gas produced from industrial fossil fuel combustion."
        ),
        SchemaFieldInfo(
            field_name="CO", display_name="CO (Carbon Monoxide)", unit="mg/m³",
            min_value=0.0, max_value=50.0, default_value=1.2, required=True,
            description="Odorless toxic gas from incomplete combustion."
        ),
        SchemaFieldInfo(
            field_name="O3", display_name="O3 (Ground-level Ozone)", unit="µg/m³",
            min_value=0.0, max_value=300.0, default_value=35.0, required=True,
            description="Secondary pollutant formed by sunlight reacting with NOx."
        ),
        SchemaFieldInfo(
            field_name="NO", display_name="NO (Nitric Oxide)", unit="µg/m³",
            min_value=0.0, max_value=200.0, default_value=12.0, required=False,
            description="Primary nitrogen oxide emitted directly from exhausts."
        ),
        SchemaFieldInfo(
            field_name="NOx", display_name="NOx (Total Nitrogen Oxides)", unit="ppb",
            min_value=0.0, max_value=400.0, default_value=45.0, required=False,
            description="Combined concentration of NO and NO2."
        ),
        SchemaFieldInfo(
            field_name="NH3", display_name="NH3 (Ammonia)", unit="µg/m³",
            min_value=0.0, max_value=200.0, default_value=15.0, required=False,
            description="Gas from agricultural runoff and fertilizer emissions."
        )
    ]
    return DynamicSchemaResponse(
        fields=fields,
        model_version="Heterogeneous Stacking Ensemble v1.0",
        cpcb_risk_levels=CLASS_NAMES
    )

@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict_aqi_risk(payload: PollutantInput):
    """
    Classify Air Quality Risk from input pollutant readings,
    return class probabilities and local SHAP feature explanations.
    """
    if "ensemble_model" not in artifacts:
        raise HTTPException(status_code=500, detail="Models not initialized.")
        
    prep = artifacts["preprocessor"]
    model = artifacts["ensemble_model"]
    xgb = artifacts["xgb_model"]
    explainer = artifacts["shap_explainer"]
    
    fe = prep["feature_engineer"]
    imputer = prep["imputer"]
    raw_features = prep["raw_features"]
    engineered_features = prep["engineered_features"]
    
    # 1. Prepare Input DataFrame
    input_dict = payload.model_dump(by_alias=True)
    
    # Fill missing optional raw features with 0.0 or train median default
    input_row = {}
    for feat in raw_features:
        input_row[feat] = input_dict.get(feat, 0.0)
        
    df_raw = pd.DataFrame([input_row])
    
    # 2. Transform input using fitted pipeline
    df_fe = fe.transform(df_raw)
    X_proc = imputer.transform(df_fe)
    df_proc = pd.DataFrame(X_proc, columns=engineered_features)
    
    # 3. Model Inference
    pred_code = int(model.predict(X_proc)[0])
    pred_category = CLASS_NAMES[pred_code]
    probas = model.predict_proba(X_proc)[0]
    
    class_probabilities = {CLASS_NAMES[i]: float(p) for i, p in enumerate(probas)}
    
    # 4. Local SHAP Values
    shap_vals = explainer(df_proc)
    if len(shap_vals.shape) == 3:
        shap_single = shap_vals[0, :, pred_code].values
    else:
        shap_single = shap_vals[0].values
        
    # Top SHAP Feature Impacts
    shap_impacts = []
    for feat, raw_val, s_val in zip(engineered_features, df_proc.iloc[0].values, shap_single):
        direction = "increases_risk" if s_val > 0 else "decreases_risk"
        
        feat_clean = feat.replace("_", " ")
        if direction == "increases_risk":
            explanation = f"Elevated {feat_clean} ({raw_val:.1f}) pushed the risk prediction higher toward '{pred_category}'."
        else:
            explanation = f"Moderate {feat_clean} ({raw_val:.1f}) helped keep the risk score lower."
            
        shap_impacts.append(FeatureShapImpact(
            feature=feat,
            feature_name_clean=feat_clean,
            raw_value=float(raw_val),
            shap_value=float(s_val),
            direction=direction,
            explanation=explanation
        ))
        
    # Sort SHAP impacts by absolute impact
    shap_impacts.sort(key=lambda x: abs(x.shap_value), reverse=True)
    top_shap_features = shap_impacts[:6]
    
    # 5. CPCB Health Advisory Breakdown
    bp_info = CPCB_AQI_BREAKPOINTS.get(pred_category, (0, 500, "#333333", "No advisory available."))
    
    actions_map = {
        "Good": ["Air quality is optimal.", "Ideal for outdoor activities and exercise."],
        "Satisfactory": ["Unusually sensitive people should consider reducing prolonged outdoor exertion."],
        "Moderate": ["Children, elderly, and people with respiratory diseases should limit prolonged outdoor exposure."],
        "Poor": ["Wear N95 masks outdoors.", "Limit outdoor exercise.", "Use air purifiers indoors."],
        "Very Poor": ["Avoid outdoor physical activities.", "Sensitive groups must remain indoors.", "Close windows."],
        "Severe": ["Public health alert: Stay indoors.", "Avoid all physical activities outdoors.", "Use air purifiers."]
    }
    
    health_advisory = HealthAdvisory(
        risk_level=pred_category,
        color_code=bp_info[2],
        aqi_range=f"AQI Sub-index equivalent: {bp_info[0]} - {bp_info[1]}",
        health_impact=bp_info[3],
        recommended_actions=actions_map.get(pred_category, ["Follow local health authorities advice."])
    )
    
    disclaimer = (
        "RESPONSIBLE AI NOTICE: This prediction is generated by an academic ensemble machine learning model "
        "for decision support and educational research. It is NOT an official government AQI reading or medical advice."
    )
    
    return PredictionResponse(
        predicted_category=pred_category,
        predicted_class_code=pred_code,
        class_probabilities=class_probabilities,
        top_shap_features=top_shap_features,
        health_advisory=health_advisory,
        disclaimer=disclaimer
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
