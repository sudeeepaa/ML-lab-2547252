import json
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import shap

from src.config import (
    MODELS_DIR, TEST_DATA_FILE, EXPLAINABILITY_DIR,
    CLASS_NAMES, INVERSE_CLASS_MAPPING, TARGET_COL
)

def run_explainability():
    print("=== STEP 6: SHAP Explainability Generation ===")
    
    # 1. Load Preprocessor & Best Tree Model (XGBoost)
    prep_artifact = joblib.load(MODELS_DIR / "preprocessor.joblib")
    fe = prep_artifact["feature_engineer"]
    imputer = prep_artifact["imputer"]
    raw_features = prep_artifact["raw_features"]
    engineered_features = prep_artifact["engineered_features"]
    
    xgb_model = joblib.load(MODELS_DIR / "boosting_xgboost.joblib")
    
    # 2. Load Test Data
    test_df = pd.read_csv(TEST_DATA_FILE)
    X_test_raw = test_df[raw_features].copy()
    
    X_test_fe = fe.transform(X_test_raw)
    X_test_proc = imputer.transform(X_test_fe)
    
    df_test_proc = pd.DataFrame(X_test_proc, columns=engineered_features)
    
    print("Initializing SHAP TreeExplainer for XGBoost model...")
    explainer = shap.TreeExplainer(xgb_model)
    shap_values = explainer(df_test_proc)
    
    # 3. GLOBAL EXPLAINABILITY: Summary Beeswarm Plot
    plt.figure(figsize=(10, 7))
    # If multi-class, shap_values shape is (samples, features, classes)
    # We take class 3 ("Poor") or max risk class to demonstrate driver features
    if len(shap_values.shape) == 3:
        # Average across classes or select specific high-risk class
        class_idx = 3  # "Poor" / High risk class
        shap_values_class = shap_values[:, :, class_idx]
        plt.title(f"Global SHAP Summary Plot (Risk Category: '{CLASS_NAMES[class_idx]}')", fontsize=12, fontweight="bold")
        shap.summary_plot(shap_values_class, df_test_proc, show=False)
    else:
        plt.title("Global SHAP Summary Beeswarm Plot", fontsize=12, fontweight="bold")
        shap.summary_plot(shap_values, df_test_proc, show=False)
        
    plt.tight_layout()
    plt.savefig(EXPLAINABILITY_DIR / "shap_summary.png", dpi=300, bbox_inches="tight")
    plt.close()
    print(f"Saved global SHAP summary plot to: {EXPLAINABILITY_DIR / 'shap_summary.png'}")
    
    # 4. Global Feature Importance Ranking Plot
    if len(shap_values.shape) == 3:
        mean_abs_shap = np.mean(np.abs(shap_values.values), axis=(0, 2))
    else:
        mean_abs_shap = np.mean(np.abs(shap_values.values), axis=0)
        
    importance_df = pd.DataFrame({
        "Feature": engineered_features,
        "Mean |SHAP Value|": mean_abs_shap
    }).sort_values(by="Mean |SHAP Value|", ascending=False)
    
    plt.figure(figsize=(9, 6))
    sns.barplot(x="Mean |SHAP Value|", y="Feature", data=importance_df, hue="Feature", legend=False, palette="Blues_r")
    plt.title("Global Feature Importance Ranking (Mean |SHAP Value|)", fontsize=13, fontweight="bold", pad=12)
    plt.xlabel("Mean |SHAP Value| (Impact on Model Output)", fontsize=11)
    plt.ylabel("Feature", fontsize=11)
    plt.tight_layout()
    plt.savefig(EXPLAINABILITY_DIR / "feature_importance.png", dpi=300)
    plt.close()
    print(f"Saved feature importance plot to: {EXPLAINABILITY_DIR / 'feature_importance.png'}")
    
    # -------------------------------------------------------------
    # 5. LOCAL EXPLAINABILITY: Realistic Synthetic Record
    # -------------------------------------------------------------
    print("\nGenerating Local SHAP Explanation for Synthetic Input Record...")
    # Synthetic scenario: Severe winter smog day in Delhi/NCR
    synthetic_record_raw = pd.DataFrame([{
        "PM2.5": 185.0,   # Elevated fine particulate
        "PM10": 290.0,    # Elevated coarse particulate
        "NO": 45.0,
        "NO2": 75.0,     # Elevated NO2
        "NOx": 110.0,
        "NH3": 35.0,
        "CO": 2.2,       # Elevated carbon monoxide
        "SO2": 28.0,
        "O3": 55.0,
        "Benzene": 4.5,
        "Toluene": 12.0,
        "Xylene": 3.0
    }])
    
    synth_fe = fe.transform(synthetic_record_raw)
    synth_proc = imputer.transform(synth_fe)
    df_synth_proc = pd.DataFrame(synth_proc, columns=engineered_features)
    
    pred_class_idx = int(xgb_model.predict(synth_proc)[0])
    pred_class_label = CLASS_NAMES[pred_class_idx]
    pred_probas = xgb_model.predict_proba(synth_proc)[0]
    
    print(f"Synthetic Record Prediction: '{pred_class_label}' (Confidence: {pred_probas[pred_class_idx]*100:.1f}%)")
    
    synth_shap = explainer(df_synth_proc)
    
    plt.figure(figsize=(10, 6))
    if len(synth_shap.shape) == 3:
        shap_single = synth_shap[0, :, pred_class_idx]
    else:
        shap_single = synth_shap[0]
        
    shap.plots.waterfall(shap_single, show=False)
    plt.title(f"Local SHAP Explanation for Synthetic Record\nPredicted Risk: '{pred_class_label}'", fontsize=12, fontweight="bold", pad=12)
    plt.tight_layout()
    plt.savefig(EXPLAINABILITY_DIR / "shap_local_synthetic.png", dpi=300, bbox_inches="tight")
    plt.close()
    print(f"Saved local SHAP explanation plot to: {EXPLAINABILITY_DIR / 'shap_local_synthetic.png'}")
    
    # Save synthetic prediction summary JSON
    synthetic_summary = {
        "synthetic_input": synthetic_record_raw.to_dict(orient="records")[0],
        "predicted_category": pred_class_label,
        "class_probabilities": {CLASS_NAMES[i]: float(prob) for i, prob in enumerate(pred_probas)},
        "top_shap_contributors": {
            feat: float(val) for feat, val in zip(engineered_features, shap_single.values)
        }
    }
    with open(EXPLAINABILITY_DIR / "synthetic_prediction_explanation.json", "w") as f:
        json.dump(synthetic_summary, f, indent=2)

if __name__ == "__main__":
    run_explainability()
