import json
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, ConfusionMatrixDisplay
)

from src.config import (
    TEST_DATA_FILE, MODELS_DIR, FIGURES_DIR, METRICS_DIR,
    CLASS_NAMES, TARGET_COL
)

def evaluate_models_on_test_set():
    print("=== STEP 5: Model Evaluation on Untouched Test Set ===")
    
    # 1. Load Preprocessor Artifact
    prep_artifact = joblib.load(MODELS_DIR / "preprocessor.joblib")
    fe = prep_artifact["feature_engineer"]
    imputer = prep_artifact["imputer"]
    raw_features = prep_artifact["raw_features"]
    
    # 2. Load Test Data
    test_df = pd.read_csv(TEST_DATA_FILE)
    X_test_raw = test_df[raw_features].copy()
    y_test = test_df[TARGET_COL].values
    
    # Transform Test Data using fitted train transformations ONLY
    X_test_fe = fe.transform(X_test_raw)
    X_test_proc = imputer.transform(X_test_fe)
    
    print(f"Test set shape: {X_test_proc.shape}")
    
    # 3. Load Trained Models
    models = {
        "Baseline (Decision Tree)": joblib.load(MODELS_DIR / "baseline_decision_tree.joblib"),
        "Bagging (Random Forest)": joblib.load(MODELS_DIR / "bagging_random_forest.joblib"),
        "Boosting (XGBoost)": joblib.load(MODELS_DIR / "boosting_xgboost.joblib"),
        "Stacking Ensemble": joblib.load(MODELS_DIR / "stacking_ensemble.joblib")
    }
    
    metrics_summary = {}
    
    # Set plot style
    sns.set_theme(style="white")
    
    for name, model in models.items():
        print(f"\nEvaluating: {name}")
        y_pred = model.predict(X_test_proc)
        y_proba = model.predict_proba(X_test_proc)
        
        acc = accuracy_score(y_test, y_pred)
        prec_macro = precision_score(y_test, y_pred, average="macro", zero_division=0)
        rec_macro = recall_score(y_test, y_pred, average="macro", zero_division=0)
        f1_macro = f1_score(y_test, y_pred, average="macro", zero_division=0)
        
        prec_weighted = precision_score(y_test, y_pred, average="weighted", zero_division=0)
        rec_weighted = recall_score(y_test, y_pred, average="weighted", zero_division=0)
        f1_weighted = f1_score(y_test, y_pred, average="weighted", zero_division=0)
        
        try:
            auc_ovr = roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro")
        except Exception:
            auc_ovr = np.nan
            
        metrics_summary[name] = {
            "Accuracy": float(acc),
            "F1 (Macro)": float(f1_macro),
            "F1 (Weighted)": float(f1_weighted),
            "Precision (Macro)": float(prec_macro),
            "Precision (Weighted)": float(prec_weighted),
            "Recall (Macro)": float(rec_macro),
            "Recall (Weighted)": float(rec_weighted),
            "ROC-AUC (OvR Macro)": float(auc_ovr)
        }
        
        print(f"  Accuracy:       {acc:.4f}")
        print(f"  F1 (Macro):     {f1_macro:.4f}")
        print(f"  F1 (Weighted):  {f1_weighted:.4f}")
        print(f"  ROC-AUC (OvR):  {auc_ovr:.4f}")
        
        # Save Confusion Matrix Plot
        fig, ax = plt.subplots(figsize=(7, 6))
        cm = confusion_matrix(y_test, y_pred)
        disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=CLASS_NAMES)
        disp.plot(cmap="Blues", ax=ax, colorbar=True, values_format="d")
        ax.set_title(f"Confusion Matrix: {name}", fontsize=12, fontweight="bold", pad=10)
        plt.xticks(rotation=30)
        plt.tight_layout()
        
        clean_name = name.lower().replace(" ", "_").replace("(", "").replace(")", "")
        plt.savefig(FIGURES_DIR / f"confusion_matrix_{clean_name}.png", dpi=300)
        plt.close()

    # Save Metrics JSON
    with open(METRICS_DIR / "model_comparison.json", "w") as f:
        json.dump(metrics_summary, f, indent=2)
        
    # Generate Model Comparison Bar Chart
    df_metrics = pd.DataFrame(metrics_summary).T
    
    plt.figure(figsize=(10, 6))
    x = np.arange(len(df_metrics.index))
    width = 0.2
    
    fig, ax = plt.subplots(figsize=(12, 6))
    bars1 = ax.bar(x - 1.5*width, df_metrics["Accuracy"], width, label="Accuracy", color="#2b5c8f")
    bars2 = ax.bar(x - 0.5*width, df_metrics["F1 (Weighted)"], width, label="F1 (Weighted)", color="#4682b4")
    bars3 = ax.bar(x + 0.5*width, df_metrics["Precision (Weighted)"], width, label="Precision (Weighted)", color="#6baed6")
    bars4 = ax.bar(x + 1.5*width, df_metrics["ROC-AUC (OvR Macro)"], width, label="ROC-AUC (OvR)", color="#9ecae1")
    
    ax.set_ylabel("Score", fontsize=12, fontweight="bold")
    ax.set_title("Untouched Test Set Evaluation Across Ensemble Architectures", fontsize=14, fontweight="bold", pad=12)
    ax.set_xticks(x)
    ax.set_xticklabels(df_metrics.index, fontsize=10, fontweight="bold")
    ax.set_ylim(0.5, 1.0)
    ax.legend(loc="lower right")
    ax.grid(axis="y", linestyle="--", alpha=0.7)
    
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "model_comparison.png", dpi=300)
    plt.close()
    
    # Generate Markdown Summary Table
    md_table = "### Untouched Test Set Evaluation Summary\n\n"
    md_table += "| Model Architecture | Accuracy | F1 (Macro) | F1 (Weighted) | Precision (Weighted) | Recall (Weighted) | ROC-AUC (OvR) |\n"
    md_table += "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n"
    for name, m in metrics_summary.items():
        md_table += f"| **{name}** | {m['Accuracy']:.4f} | {m['F1 (Macro)']:.4f} | {m['F1 (Weighted)']:.4f} | {m['Precision (Weighted)']:.4f} | {m['Recall (Weighted)']:.4f} | {m['ROC-AUC (OvR Macro)']:.4f} |\n"
        
    with open(METRICS_DIR / "model_comparison.md", "w") as f:
        f.write(md_table)
        
    print("\nModel comparison summary table:")
    print(md_table)
    print(f"Evaluation completed! Results saved to {METRICS_DIR} and {FIGURES_DIR}")

if __name__ == "__main__":
    evaluate_models_on_test_set()
