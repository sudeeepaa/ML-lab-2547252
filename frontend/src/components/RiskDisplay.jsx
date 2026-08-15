import React from 'react';

const CFG = {
  "Good":         { color: "#10b981", bg: "#ecfdf5", border: "#6ee7b7", aqi: "0 – 50"   },
  "Satisfactory": { color: "#84cc16", bg: "#f7fee7", border: "#bef264", aqi: "51 – 100" },
  "Moderate":     { color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d", aqi: "101 – 200" },
  "Poor":         { color: "#f97316", bg: "#fff7ed", border: "#fdba74", aqi: "201 – 300" },
  "Very Poor":    { color: "#ef4444", bg: "#fef2f2", border: "#fca5a5", aqi: "301 – 400" },
  "Severe":       { color: "#7c3aed", bg: "#f5f3ff", border: "#c4b5fd", aqi: "401 – 500" },
};

function Ring({ pct, color, size = 100 }) {
  const r = size / 2 - 9;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const fill = circ * (pct / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="#e2e8f0" strokeWidth="8" />
      <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${fill} ${circ - fill}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${c} ${c})`}
        style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
      />
      <text x={c} y={c - 5} textAnchor="middle" fontSize="15" fontWeight="800"
        fill="#1a202c" fontFamily="Inter,sans-serif">{pct.toFixed(0)}%</text>
      <text x={c} y={c + 11} textAnchor="middle" fontSize="9" fill="#718096"
        fontFamily="Inter,sans-serif">confidence</text>
    </svg>
  );
}

export default function RiskDisplay({ result }) {
  if (!result) return null;
  const { predicted_category, health_advisory, class_probabilities } = result;
  const cfg = CFG[predicted_category] || { color: "#3b82f6", bg: "#eff6ff", border: "#93c5fd", aqi: "—" };
  const pct = (class_probabilities?.[predicted_category] || 0) * 100;

  return (
    <div className="card" style={{ borderTop: `3px solid ${cfg.color}` }}>
      <div className="card-header">
        <div>
          <div className="card-title">Prediction Result</div>
          <div className="card-subtitle">Stacking Ensemble · CPCB Classification</div>
        </div>
        <span className="risk-badge" style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
          {predicted_category}
        </span>
      </div>

      <div className="card-body">
        <div className="result-summary">
          <Ring pct={pct} color={cfg.color} size={96} />
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
              AQI Sub-index Range
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: cfg.color, lineHeight: 1 }}>{cfg.aqi}</div>
            <div style={{ fontSize: '0.72rem', color: '#718096', marginTop: 4 }}>CPCB India breakpoints</div>
          </div>
        </div>

        {health_advisory && (
          <div className="advisory" style={{ borderLeftColor: cfg.color }}>
            <div className="advisory-impact">{health_advisory.health_impact}</div>
            {health_advisory.recommended_actions?.map((a, i) => (
              <div key={i} className="advisory-action" style={{ '--c': cfg.color }}>
                {a}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
