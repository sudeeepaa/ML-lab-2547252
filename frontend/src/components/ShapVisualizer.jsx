import React, { useState } from 'react';

export default function ShapVisualizer({ shapFeatures }) {
  const [hovered, setHovered] = useState(null);
  if (!shapFeatures?.length) return null;

  const maxAbs = Math.max(...shapFeatures.map(f => Math.abs(f.shap_value)), 0.001);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">SHAP Feature Impact</div>
          <div className="card-subtitle">Local explanation — ranked by absolute influence</div>
        </div>
        <div style={{ display: 'flex', gap: 14, fontSize: '0.71rem', fontWeight: 600 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 20, height: 8, borderRadius: 4, background: 'linear-gradient(90deg,#fca5a5,#ef4444)', display: 'inline-block' }} />
            Increases risk
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 20, height: 8, borderRadius: 4, background: 'linear-gradient(90deg,#6ee7b7,#10b981)', display: 'inline-block' }} />
            Reduces risk
          </span>
        </div>
      </div>

      <div className="card-body" style={{ padding: '14px 20px' }}>
        {shapFeatures.map((item, i) => {
          const isPos   = item.shap_value >= 0;
          const color   = isPos ? '#ef4444' : '#10b981';
          const gradBg  = isPos
            ? 'linear-gradient(90deg, #fca5a5, #ef4444)'
            : 'linear-gradient(90deg, #6ee7b7, #10b981)';
          const lightBg = isPos ? '#fef2f2' : '#f0fdf4';
          const frac    = Math.abs(item.shap_value) / maxAbs;
          const isHov   = hovered === i;

          return (
            <div
              key={i}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{
                display: 'grid',
                gridTemplateColumns: '24px 100px 1fr 84px',
                alignItems: 'center',
                gap: '0 10px',
                padding: '8px 10px',
                borderRadius: 8,
                background: isHov ? lightBg : 'transparent',
                cursor: 'default',
                transition: 'background 0.15s',
                marginBottom: 3,
              }}
            >
              {/* Rank badge */}
              <div style={{
                width: 22, height: 22,
                borderRadius: '50%',
                background: i === 0 ? color : '#f3f4f6',
                color: i === 0 ? '#fff' : '#9ca3af',
                fontSize: '0.7rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {i + 1}
              </div>

              {/* Feature name */}
              <div style={{
                fontSize: '0.82rem',
                fontWeight: isHov || i === 0 ? 700 : 500,
                color: isHov ? '#111827' : i === 0 ? '#111827' : '#374151',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {item.feature_name_clean}
              </div>

              {/* Gradient bar */}
              <div style={{ display: 'flex', alignItems: 'center', height: 28, position: 'relative' }}>
                <div style={{
                  position: 'absolute', left: 0, right: 0, height: 10,
                  background: '#f3f4f6', borderRadius: 5,
                }} />
                <div style={{
                  position: 'relative',
                  height: 10,
                  width: `${Math.max(1.5, frac * 100)}%`,
                  background: gradBg,
                  borderRadius: 5,
                  boxShadow: isHov ? `0 2px 8px ${color}50` : 'none',
                  transition: 'box-shadow 0.2s, width 0.6s cubic-bezier(0.4,0,0.2,1)',
                }} />
              </div>

              {/* Values */}
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: '0.86rem', fontWeight: 800, color,
                  letterSpacing: '-0.01em', lineHeight: 1.2,
                }}>
                  {isPos ? '+' : ''}{item.shap_value.toFixed(3)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginTop: 1 }}>
                  val {typeof item.raw_value === 'number' ? item.raw_value.toFixed(1) : item.raw_value}
                </div>
              </div>
            </div>
          );
        })}

        {/* Hover explanation */}
        {hovered !== null && shapFeatures[hovered] && (
          <div style={{
            marginTop: 10,
            padding: '10px 13px',
            background: '#f8fafc',
            border: '1px solid #e5e7eb',
            borderRadius: 7,
            fontSize: '0.79rem',
            color: '#4b5563',
            lineHeight: 1.6,
            animation: 'fadeIn 0.2s ease',
          }}>
            <strong style={{ color: '#111827' }}>{shapFeatures[hovered].feature_name_clean}</strong>
            {' — '}
            {shapFeatures[hovered].explanation}
          </div>
        )}
      </div>
    </div>
  );
}
