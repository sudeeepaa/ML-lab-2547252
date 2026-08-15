import joblib
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import RandomizedSearchCV
from xgboost import XGBClassifier

from src.config import (
    TRAIN_DATA_FILE, VAL_DATA_FILE, MODELS_DIR,
    RAW_POLLUTANT_FEATURES, TARGET_COL, RANDOM_SEED
)
from src.feature_engineering import AirQualityFeatureEngineer, get_feature_names_after_engineering

def load_data():
    train_df = pd.read_csv(TRAIN_DATA_FILE)
    val_df = pd.read_csv(VAL_DATA_FILE)
    
    # Feature columns available in raw data
    feature_cols = [c for c in RAW_POLLUTANT_FEATURES if c in train_df.columns]
    
    X_train_raw = train_df[feature_cols].copy()
    y_train = train_df[TARGET_COL].values
    
    X_val_raw = val_df[feature_cols].copy()
    y_val = val_df[TARGET_COL].values
    
    return X_train_raw, y_train, X_val_raw, y_val, feature_cols

def train_all_models():
    X_train_raw, y_train, X_val_raw, y_val, feature_cols = load_data()
    
    print("=== STEP 1: Feature Engineering & Preprocessing (Training Set Only) ===")
    fe = AirQualityFeatureEngineer()
    X_train_fe = fe.transform(X_train_raw)
    X_val_fe = fe.transform(X_val_raw)
    
    engineered_feature_names = get_feature_names_after_engineering(feature_cols)
    
    # Fit Median Imputer on Train set ONLY
    from sklearn.impute import SimpleImputer
    imputer = SimpleImputer(strategy="median")
    X_train_proc = imputer.fit_transform(X_train_fe)
    X_val_proc = imputer.transform(X_val_fe)
    
    # Save Preprocessor Artifact
    preprocessor_artifact = {
        "feature_engineer": fe,
        "imputer": imputer,
        "raw_features": feature_cols,
        "engineered_features": engineered_feature_names
    }
    joblib.dump(preprocessor_artifact, MODELS_DIR / "preprocessor.joblib")
    print(f"Saved preprocessor to: {MODELS_DIR / 'preprocessor.joblib'}")
    
    print(f"Processed training set shape: {X_train_proc.shape}")
    
    # -------------------------------------------------------------
    # 1. BASELINE MODEL: Decision Tree
    # -------------------------------------------------------------
    print("\n--- 1. Training Baseline Decision Tree ---")
    dt_baseline = DecisionTreeClassifier(max_depth=4, random_state=RANDOM_SEED)
    dt_baseline.fit(X_train_proc, y_train)
    dt_val_acc = dt_baseline.score(X_val_proc, y_val)
    print(f"Baseline Decision Tree Validation Accuracy: {dt_val_acc:.4f}")
    joblib.dump(dt_baseline, MODELS_DIR / "baseline_decision_tree.joblib")
    
    # -------------------------------------------------------------
    # 2. BAGGING MODEL: Random Forest (Hyperparameter Tuned)
    # -------------------------------------------------------------
    print("\n--- 2. Tuning Bagging Model (Random Forest) ---")
    rf_param_grid = {
        "n_estimators": [100, 200, 300],
        "max_depth": [10, 15, 20, None],
        "min_samples_leaf": [1, 2, 5],
        "max_features": ["sqrt", "log2"]
    }
    rf_base = RandomForestClassifier(random_state=RANDOM_SEED, n_jobs=-1)
    rf_search = RandomizedSearchCV(
        rf_base, rf_param_grid, n_iter=8, cv=3, scoring="f1_weighted",
        random_state=RANDOM_SEED, n_jobs=-1, verbose=1
    )
    rf_search.fit(X_train_proc, y_train)
    best_rf = rf_search.best_estimator_
    rf_val_acc = best_rf.score(X_val_proc, y_val)
    print(f"Best Random Forest Params: {rf_search.best_params_}")
    print(f"Random Forest Validation Accuracy: {rf_val_acc:.4f}")
    joblib.dump(best_rf, MODELS_DIR / "bagging_random_forest.joblib")
    
    # -------------------------------------------------------------
    # 3. BOOSTING MODEL: XGBoost (Hyperparameter Tuned)
    # -------------------------------------------------------------
    print("\n--- 3. Tuning Boosting Model (XGBoost) ---")
    xgb_param_grid = {
        "n_estimators": [100, 200, 300],
        "max_depth": [4, 6, 8],
        "learning_rate": [0.03, 0.08, 0.15],
        "subsample": [0.7, 0.85, 1.0],
        "colsample_bytree": [0.7, 0.85, 1.0]
    }
    xgb_base = XGBClassifier(
        objective="multi:softprob",
        eval_metric="mlogloss",
        random_state=RANDOM_SEED,
        n_jobs=-1
    )
    xgb_search = RandomizedSearchCV(
        xgb_base, xgb_param_grid, n_iter=8, cv=3, scoring="f1_weighted",
        random_state=RANDOM_SEED, n_jobs=-1, verbose=1
    )
    xgb_search.fit(X_train_proc, y_train)
    best_xgb = xgb_search.best_estimator_
    xgb_val_acc = best_xgb.score(X_val_proc, y_val)
    print(f"Best XGBoost Params: {xgb_search.best_params_}")
    print(f"XGBoost Validation Accuracy: {xgb_val_acc:.4f}")
    joblib.dump(best_xgb, MODELS_DIR / "boosting_xgboost.joblib")
    
    # -------------------------------------------------------------
    # 4. HETEROGENEOUS STACKING ENSEMBLE
    # -------------------------------------------------------------
    print("\n--- 4. Training Heterogeneous Stacking Ensemble ---")
    # Base Estimators: Best Random Forest & Best XGBoost
    estimators = [
        ("rf", best_rf),
        ("xgb", best_xgb)
    ]
    # Meta-learner: Logistic Regression trained on out-of-fold cross-validated predictions
    meta_learner = LogisticRegression(max_iter=1000, random_state=RANDOM_SEED)
    
    stacking_clf = StackingClassifier(
        estimators=estimators,
        final_estimator=meta_learner,
        cv=5,
        n_jobs=-1,
        passthrough=False
    )
    stacking_clf.fit(X_train_proc, y_train)
    stack_val_acc = stacking_clf.score(X_val_proc, y_val)
    print(f"Stacking Ensemble Validation Accuracy: {stack_val_acc:.4f}")
    joblib.dump(stacking_clf, MODELS_DIR / "stacking_ensemble.joblib")
    
    print("\nTraining completed successfully! All models saved to models/")

if __name__ == "__main__":
    train_all_models()
