import React, { useState } from 'react';

const COLORS = {
  "Good": "#10b981", "Satisfactory": "#84cc16", "Moderate": "#f59e0b",
  "Poor": "#f97316", "Very Poor": "#ef4444", "Severe": "#7c3aed"
};

export default function ProbabilityChart({ probabilities, predicted }) {
  const [hovered, setHovered] = useState(null);
  if (!probabilities) return null;

  const entries = Object.entries(probabilities);
  const maxProb = Math.max(...entries.map(([, v]) => v));

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Class Probability Distribution</div>
          <div className="card-subtitle">Ensemble confidence across all CPCB risk tiers</div>
        </div>
      </div>
      <div className="card-body">
        {/* SVG vertical bar chart */}
        <svg width="100%" viewBox="0 0 480 170" style={{ display: 'block', overflow: 'visible' }}>
          {entries.map(([cat, prob], i) => {
            const n = entries.length;
            const slotW = 480 / n;
            const barW = Math.min(40, slotW - 16);
            const cx = i * slotW + slotW / 2;
            const maxBarH = 100;
            const h = Math.max(3, (prob / (maxProb || 1)) * maxBarH);
            const y = maxBarH - h + 10;
            const color = COLORS[cat] || '#3b82f6';
            const isActive = cat === predicted;
            const isHov = hovered === cat;
            const opacity = isActive ? 1 : isHov ? 0.9 : 0.38;

            return (
              <g key={cat} style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHovered(cat)}
                onMouseLeave={() => setHovered(null)}>
                {/* Hover bg */}
                <rect x={cx - slotW / 2} y={0} width={slotW} height={155}
                  fill={isHov ? '#f8fafc' : 'transparent'} rx={4} />
                {/* Bar */}
                <rect x={cx - barW / 2} y={y} width={barW} height={h}
                  rx={4} fill={color} opacity={opacity}
                  style={{ transition: 'opacity 0.2s, height 0.5s' }} />
                {/* % label */}
                <text x={cx} y={y - 4} textAnchor="middle" fontSize="10.5"
                  fontWeight="700" fill={isActive || isHov ? '#1a202c' : '#a0aec0'}
                  fontFamily="Inter,sans-serif" style={{ transition: 'fill 0.2s' }}>
                  {(prob * 100).toFixed(1)}%
                </text>
                {/* Category label — split on space for "Very Poor" */}
                {cat.split(' ').map((word, wi) => (
                  <text key={wi} x={cx} y={128 + wi * 12} textAnchor="middle" fontSize="9.5"
                    fontWeight={isActive ? '700' : '400'}
                    fill={isActive ? color : '#718096'}
                    fontFamily="Inter,sans-serif">
                    {word}
                  </text>
                ))}
              </g>
            );
          })}
          {/* Baseline */}
          <line x1={0} x2={480} y1={110} y2={110} stroke="#e2e8f0" strokeWidth={1} />
        </svg>
      </div>
    </div>
  );
}
