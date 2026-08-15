from typing import Dict, List, Optional
from pydantic import BaseModel, Field

class PollutantInput(BaseModel):
    PM2_5: float = Field(..., alias="PM2.5", ge=0.0, le=1000.0, description="Particulate Matter < 2.5 µm (µg/m³)")
    PM10: float = Field(..., ge=0.0, le=1500.0, description="Particulate Matter < 10 µm (µg/m³)")
    NO: Optional[float] = Field(0.0, ge=0.0, le=500.0, description="Nitric Oxide (µg/m³)")
    NO2: float = Field(..., ge=0.0, le=500.0, description="Nitrogen Dioxide (µg/m³)")
    NOx: Optional[float] = Field(0.0, ge=0.0, le=800.0, description="Nitrogen Oxides (ppb)")
    NH3: Optional[float] = Field(0.0, ge=0.0, le=500.0, description="Ammonia (µg/m³)")
    CO: float = Field(..., ge=0.0, le=100.0, description="Carbon Monoxide (mg/m³)")
    SO2: float = Field(..., ge=0.0, le=500.0, description="Sulfur Dioxide (µg/m³)")
    O3: float = Field(..., ge=0.0, le=500.0, description="Ozone (µg/m³)")
    Benzene: Optional[float] = Field(0.0, ge=0.0, le=200.0, description="Benzene (µg/m³)")
    Toluene: Optional[float] = Field(0.0, ge=0.0, le=300.0, description="Toluene (µg/m³)")
    Xylene: Optional[float] = Field(0.0, ge=0.0, le=200.0, description="Xylene (µg/m³)")

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "PM2.5": 120.5,
                "PM10": 185.0,
                "NO": 25.0,
                "NO2": 55.4,
                "NOx": 78.0,
                "NH3": 18.2,
                "CO": 1.8,
                "SO2": 16.5,
                "O3": 42.0,
                "Benzene": 2.1,
                "Toluene": 5.4,
                "Xylene": 1.2
            }
        }

class FeatureShapImpact(BaseModel):
    feature: str
    feature_name_clean: str
    raw_value: float
    shap_value: float
    direction: str  # 'increases_risk' or 'decreases_risk'
    explanation: str

class HealthAdvisory(BaseModel):
    risk_level: str
    color_code: str
    aqi_range: str
    health_impact: str
    recommended_actions: List[str]

class PredictionResponse(BaseModel):
    predicted_category: str
    predicted_class_code: int
    class_probabilities: Dict[str, float]
    top_shap_features: List[FeatureShapImpact]
    health_advisory: HealthAdvisory
    disclaimer: str

class SchemaFieldInfo(BaseModel):
    field_name: str
    display_name: str
    unit: str
    min_value: float
    max_value: float
    default_value: float
    required: bool
    description: str

class DynamicSchemaResponse(BaseModel):
    fields: List[SchemaFieldInfo]
    model_version: str
    cpcb_risk_levels: List[str]
