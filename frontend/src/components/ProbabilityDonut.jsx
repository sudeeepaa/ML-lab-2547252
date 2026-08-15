import React, { useState } from 'react';

const CFG = {
  "Good":         { color: "#10b981", light: "#d1fae5" },
  "Satisfactory": { color: "#84cc16", light: "#d9f99d" },
  "Moderate":     { color: "#f59e0b", light: "#fde68a" },
  "Poor":         { color: "#f97316", light: "#fed7aa" },
  "Very Poor":    { color: "#ef4444", light: "#fecaca" },
  "Severe":       { color: "#7c3aed", light: "#ddd6fe" },
};

function describeArc(cx, cy, ro, ri, startDeg, endDeg) {
  const r = d => ((d - 90) * Math.PI) / 180;
  const s = r(startDeg), e = r(endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  const f = n => n.toFixed(3);
  return [
    `M ${f(cx + ro * Math.cos(s))} ${f(cy + ro * Math.sin(s))}`,
    `A ${ro} ${ro} 0 ${large} 1 ${f(cx + ro * Math.cos(e))} ${f(cy + ro * Math.sin(e))}`,
    `L ${f(cx + ri * Math.cos(e))} ${f(cy + ri * Math.sin(e))}`,
    `A ${ri} ${ri} 0 ${large} 0 ${f(cx + ri * Math.cos(s))} ${f(cy + ri * Math.sin(s))}`,
    'Z',
  ].join(' ');
}

export default function ProbabilityDonut({ probabilities, predicted }) {
  const [hovered, setHovered] = useState(null);
  if (!probabilities) return null;

  const entries = Object.entries(probabilities);
  const cx = 100, cy = 100, ro = 82, ri = 54;
  let cumDeg = 0;

  const segments = entries.map(([cat, p]) => {
    const deg = p * 360;
    const seg = { cat, p, s: cumDeg, e: cumDeg + Math.max(deg, p > 0.001 ? 1.5 : 0) };
    cumDeg += deg;
    return seg;
  }).filter(s => s.p > 0.001);

  const conf = (probabilities[predicted] || 0) * 100;
  const predictedColor = CFG[predicted]?.color || '#3b82f6';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Class Probability Distribution</div>
          <div className="card-subtitle">Ensemble confidence across all CPCB risk tiers</div>
        </div>
      </div>
      <div className="card-body">
        <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>

          {/* Donut */}
          <div style={{ flexShrink: 0, position: 'relative' }}>
            <svg width="200" height="200" viewBox="0 0 200 200">
              {/* Drop shadow filter */}
              <defs>
                <filter id="seg-shadow">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.12" />
                </filter>
              </defs>

              {/* Background ring */}
              <circle cx={cx} cy={cy} r={(ro + ri) / 2} fill="none"
                stroke="#f3f4f6" strokeWidth={ro - ri + 2} />

              {/* Segments */}
              {segments.map(seg => {
                const cfg = CFG[seg.cat] || { color: '#3b82f6', light: '#eff6ff' };
                const isActive = seg.cat === predicted;
                const isHov = hovered === seg.cat;
                const expandedRo = isHov || isActive ? ro + 6 : ro;
                const expandedRi = isHov || isActive ? ri - 2 : ri;
                return (
                  <path
                    key={seg.cat}
                    d={describeArc(cx, cy, expandedRo, expandedRi, seg.s, seg.e)}
                    fill={cfg.color}
                    opacity={isActive ? 1 : isHov ? 0.85 : 0.28}
                    stroke="#fff"
                    strokeWidth="2"
                    filter={isActive || isHov ? 'url(#seg-shadow)' : ''}
                    style={{ transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)', cursor: 'pointer' }}
                    onMouseEnter={() => setHovered(seg.cat)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}

              {/* Center text */}
              <circle cx={cx} cy={cy} r={ri - 4} fill="white" />
              <text x={cx} y={cy - 14} textAnchor="middle"
                fontSize="24" fontWeight="800" fill="#111827" fontFamily="Inter,sans-serif">
                {conf.toFixed(0)}%
              </text>
              <text x={cx} y={cy + 6} textAnchor="middle"
                fontSize="9.5" fill="#9ca3af" fontFamily="Inter,sans-serif">
                confidence
              </text>
              <text x={cx} y={cy + 22} textAnchor="middle"
                fontSize="10.5" fontWeight="700" fill={predictedColor} fontFamily="Inter,sans-serif">
                {predicted}
              </text>
            </svg>
          </div>

          {/* Legend with mini bars */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {entries.map(([cat, p]) => {
              const cfg = CFG[cat] || { color: '#3b82f6', light: '#eff6ff' };
              const isActive = cat === predicted;
              const isHov = hovered === cat;
              return (
                <div
                  key={cat}
                  onMouseEnter={() => setHovered(cat)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '5px 9px', borderRadius: 7,
                    background: isActive ? cfg.light + '60' : isHov ? '#f9fafb' : 'transparent',
                    cursor: 'default', transition: 'background 0.15s',
                    border: isActive ? `1px solid ${cfg.color}30` : '1px solid transparent',
                  }}
                >
                  <span style={{
                    width: 9, height: 9, borderRadius: 2,
                    background: cfg.color,
                    opacity: isActive || isHov ? 1 : 0.4,
                    flexShrink: 0
                  }} />
                  <span style={{
                    width: 76, fontSize: '0.79rem',
                    fontWeight: isActive ? 700 : 400,
                    color: isActive ? '#111827' : '#6b7280',
                  }}>
                    {cat}
                  </span>
                  <div style={{
                    flex: 1, height: 6, background: '#f3f4f6',
                    borderRadius: 3, overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${p * 100}%`, height: '100%',
                      background: `linear-gradient(90deg, ${cfg.color}cc, ${cfg.color})`,
                      borderRadius: 3,
                      transition: 'width 0.6s ease',
                    }} />
                  </div>
                  <span style={{
                    width: 38, textAlign: 'right',
                    fontSize: '0.78rem', fontWeight: isActive ? 700 : 400,
                    color: isActive ? cfg.color : '#9ca3af',
                  }}>
                    {(p * 100).toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
