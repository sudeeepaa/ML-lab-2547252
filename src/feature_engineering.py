import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler

from src.config import RAW_POLLUTANT_FEATURES, TARGET_COL

class AirQualityFeatureEngineer(BaseEstimator, TransformerMixin):
    """
    Domain-justified feature engineering for air quality risk prediction.
    Adds ratio indicators and composite load metrics based on atmospheric chemistry.
    """
    def __init__(self, eps: float = 1e-5):
        self.eps = eps
        
    def fit(self, X: pd.DataFrame, y=None):
        return self
        
    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        X_out = X.copy()
        
        # 1. PM Fine-to-Coarse Ratio (PM2.5 / PM10)
        if "PM2.5" in X_out.columns and "PM10" in X_out.columns:
            X_out["PM_ratio"] = X_out["PM2.5"] / (X_out["PM10"] + self.eps)
        else:
            X_out["PM_ratio"] = np.nan
            
        # 2. Photochemical Nitrogen Oxide Conversion Ratio (NO2 / NOx)
        if "NO2" in X_out.columns and "NOx" in X_out.columns:
            X_out["NOx_ratio"] = X_out["NO2"] / (X_out["NOx"] + self.eps)
        else:
            X_out["NOx_ratio"] = np.nan
            
        # 3. Composite Particulate Load
        pm_cols = [c for c in ["PM2.5", "PM10"] if c in X_out.columns]
        if pm_cols:
            X_out["Particulate_Load"] = X_out[pm_cols].sum(axis=1)
        else:
            X_out["Particulate_Load"] = 0.0
            
        # 4. Composite Gas Load
        gas_cols = [c for c in ["NO2", "SO2", "CO", "O3"] if c in X_out.columns]
        if gas_cols:
            X_out["Gas_Load"] = X_out[gas_cols].sum(axis=1)
        else:
            X_out["Gas_Load"] = 0.0
            
        return X_out

def build_preprocessing_pipeline(feature_names: list[str]) -> Pipeline:
    """
    Construct a leakage-safe scikit-learn preprocessing pipeline.
    Pipeline steps:
    1. Domain Feature Engineer (calculates PM_ratio, NOx_ratio, Particulate_Load, Gas_Load)
    2. Median Imputer (fits median on train set only)
    """
    engineered_features = feature_names + ["PM_ratio", "NOx_ratio", "Particulate_Load", "Gas_Load"]
    
    num_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
    ])
    
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", num_pipeline, list(range(len(engineered_features))))
        ],
        remainder="drop"
    )
    
    full_pipeline = Pipeline([
        ("feature_engineer", AirQualityFeatureEngineer()),
        ("col_transformer", preprocessor)
    ])
    
    return full_pipeline, engineered_features

def get_feature_names_after_engineering(feature_names: list[str]) -> list[str]:
    return feature_names + ["PM_ratio", "NOx_ratio", "Particulate_Load", "Gas_Load"]
