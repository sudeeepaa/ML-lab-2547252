import React from 'react';

const CFG = {
  "Good":         { color: "#10b981", aqi: "0–50"    },
  "Satisfactory": { color: "#84cc16", aqi: "51–100"  },
  "Moderate":     { color: "#f59e0b", aqi: "101–200" },
  "Poor":         { color: "#f97316", aqi: "201–300" },
  "Very Poor":    { color: "#ef4444", aqi: "301–400" },
  "Severe":       { color: "#7c3aed", aqi: "401–500" },
};

export function AqiSpectrumBar({ active }) {
  return (
    <div style={{ padding: '12px 0 8px' }}>
      <div className="sidebar-section">
        <div className="sidebar-section-label">CPCB Risk Scale</div>
      </div>
      {Object.entries(CFG).map(([cat, { color, aqi }]) => (
        <div key={cat} className="scale-row"
          style={{ opacity: active && active !== cat ? 0.35 : 1 }}>
          <span className="scale-dot" style={{ background: color }} />
          <span className={`scale-name ${active === cat ? 'active' : ''}`}>{cat}</span>
          <span className="scale-range">{aqi}</span>
        </div>
      ))}
    </div>
  );
}

export function ModelInfo() {
  const rows = [
    { name: "Decision Tree", tag: "Baseline",  acc: "73.5%" },
    { name: "Random Forest", tag: "Bagging",   acc: "81.3%" },
    { name: "XGBoost",       tag: "Boosting",  acc: "81.5%" },
    { name: "Stacking",      tag: "Ensemble",  acc: "81.7%", best: true },
  ];
  return (
    <div style={{ paddingBottom: 16 }}>
      <div className="sidebar-section">
        <div className="sidebar-section-label">Model Suite</div>
      </div>
      <div className="sidebar-divider" />
      {rows.map(m => (
        <div key={m.name} className="model-row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={`model-name ${m.best ? 'active' : ''}`}>{m.name}</div>
            <div className="model-tag">{m.tag}</div>
          </div>
          <span className={`model-acc ${m.best ? 'active' : ''}`}>{m.acc}</span>
        </div>
      ))}
    </div>
  );
}
