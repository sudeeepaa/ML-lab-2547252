import React, { useState, useEffect } from 'react';

// Short label map so field labels never wrap
const SHORT_LABELS = {
  "PM2.5": "PM2.5",
  "PM10":  "PM10",
  "NO2":   "NO2",
  "SO2":   "SO2",
  "CO":    "CO",
  "O3":    "O3",
  "NO":    "NO",
  "NOx":   "NOx",
  "NH3":   "NH3",
};

const UNIT_MAP = {
  "PM2.5": "µg/m³",
  "PM10":  "µg/m³",
  "NO2":   "µg/m³",
  "SO2":   "µg/m³",
  "CO":    "mg/m³",
  "O3":    "µg/m³",
  "NO":    "µg/m³",
  "NOx":   "ppb",
  "NH3":   "µg/m³",
};

const PRESETS = [
  { name: "Clean Air",    values: { "PM2.5": 18, "PM10": 35, "NO2": 12, "SO2": 6,  "CO": 0.5, "O3": 25, "NO": 5,  "NOx": 15,  "NH3": 8  } },
  { name: "Urban Traffic", values: { "PM2.5": 75, "PM10": 135,"NO2": 45, "SO2": 18, "CO": 1.4, "O3": 50, "NO": 22, "NOx": 60,  "NH3": 18 } },
  { name: "Severe Smog",  values: { "PM2.5": 210,"PM10": 320,"NO2": 85, "SO2": 32, "CO": 2.8, "O3": 65, "NO": 50, "NOx": 120, "NH3": 40 } },
];

export default function PredictionForm({ onSubmit, loading, schema }) {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (schema?.fields) {
      const init = {};
      schema.fields.forEach(f => { init[f.field_name] = f.default_value; });
      setFormData(init);
    }
  }, [schema]);

  const applyPreset = (vals) => setFormData(prev => ({ ...prev, ...vals }));
  const handleChange = (name, val) => setFormData(prev => ({ ...prev, [name]: parseFloat(val) || 0 }));
  const handleSubmit = (e) => { e.preventDefault(); onSubmit(formData); };

  if (!schema?.fields) return (
    <div className="card">
      <div className="card-body">
        <div className="loading-row"><div className="spinner" /><span>Loading schema...</span></div>
      </div>
    </div>
  );

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Pollutant Readings</div>
          <div className="card-subtitle">Enter sensor values or choose a scenario preset</div>
        </div>
      </div>

      <div className="card-body">
        <form onSubmit={handleSubmit}>
          <div className="form-fields">
            {schema.fields.map(f => {
              const shortName = SHORT_LABELS[f.field_name] || f.field_name;
              const unit = UNIT_MAP[f.field_name] || f.unit;
              return (
                <div key={f.field_name} className="field-group">
                  <label className="field-label" htmlFor={`fld-${f.field_name}`}>
                    {shortName}&nbsp;<span style={{ color: '#a0aec0', fontWeight: 400 }}>({unit})</span>
                  </label>
                  <input
                    id={`fld-${f.field_name}`}
                    type="number"
                    step="0.1"
                    min={f.min_value}
                    max={f.max_value}
                    value={formData[f.field_name] ?? f.default_value}
                    onChange={e => handleChange(f.field_name, e.target.value)}
                    className="field-input"
                    required={f.required}
                  />
                </div>
              );
            })}
          </div>

          <div className="preset-strip">
            <span className="preset-strip-label">Presets:</span>
            {PRESETS.map((p, i) => (
              <button key={i} type="button" className="preset-chip" onClick={() => applyPreset(p.values)}>
                {p.name}
              </button>
            ))}
          </div>

          <button type="submit" className="predict-btn" disabled={loading}>
            {loading ? 'Running inference...' : 'Run Prediction'}
          </button>
        </form>
      </div>
    </div>
  );
}
