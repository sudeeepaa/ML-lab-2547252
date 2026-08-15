import React from 'react';

const CAT = [
  { name:'Good',         color:'#10b981', s:180, e:210, mid:195 },
  { name:'Satisfactory', color:'#84cc16', s:210, e:240, mid:225 },
  { name:'Moderate',     color:'#f59e0b', s:240, e:270, mid:255 },
  { name:'Poor',         color:'#f97316', s:270, e:300, mid:285 },
  { name:'Very Poor',    color:'#ef4444', s:300, e:330, mid:315 },
  { name:'Severe',       color:'#7c3aed', s:330, e:360, mid:345 },
];

function gArc(cx, cy, ro, ri, s, e) {
  const r = d => d * Math.PI / 180;
  const [sr, er] = [r(s), r(e)];
  const lg = e - s > 180 ? 1 : 0;
  const f  = n => n.toFixed(3);
  return [
    `M ${f(cx+ro*Math.cos(sr))} ${f(cy+ro*Math.sin(sr))}`,
    `A ${ro} ${ro} 0 ${lg} 1 ${f(cx+ro*Math.cos(er))} ${f(cy+ro*Math.sin(er))}`,
    `L ${f(cx+ri*Math.cos(er))} ${f(cy+ri*Math.sin(er))}`,
    `A ${ri} ${ri} 0 ${lg} 0 ${f(cx+ri*Math.cos(sr))} ${f(cy+ri*Math.sin(sr))}`,
    'Z',
  ].join(' ');
}

export default function AqiGauge({ predicted }) {
  if (!predicted) return null;
  const cat = CAT.find(c => c.name === predicted) || CAT[2];
  
  // Dimensions
  const cx = 170, cy = 145, ro = 105, ri = 70, nl = 88;
  // Rotation relative to 12 o'clock (270deg in arc coordinates)
  const needleRotation = cat.mid - 270;

  return (
    <div className="card" style={{ borderTop: `3px solid ${cat.color}` }}>
      <div className="card-header">
        <div>
          <div className="card-title">AQI Risk Gauge</div>
          <div className="card-subtitle">Position on CPCB risk spectrum</div>
        </div>
      </div>
      <div className="card-body" style={{ padding: '12px 20px 16px', textAlign: 'center' }}>
        <svg width="100%" viewBox="0 0 340 195" style={{ display: 'block', overflow: 'visible' }}>
          <defs>
            <filter id="needle-shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Track background */}
          <path d={gArc(cx, cy, ro + 4, ri - 4, 180, 360)} fill="#f1f5f9"/>

          {/* Colored arc segments */}
          {CAT.map(c => {
            const active = c.name === predicted;
            return (
              <path key={c.name}
                d={gArc(cx, cy, active ? ro + 8 : ro, ri, c.s + 0.8, c.e - 0.8)}
                fill={c.color}
                opacity={active ? 1 : 0.25}
                style={{ transition: 'opacity 0.4s ease, d 0.3s ease' }}
              />
            );
          })}

          {/* Tick mark dividers */}
          {[180, 210, 240, 270, 300, 330, 360].map(deg => {
            const rad = deg * Math.PI / 180;
            return (
              <line key={deg}
                x1={cx + (ri - 4) * Math.cos(rad)} y1={cy + (ri - 4) * Math.sin(rad)}
                x2={cx + (ro + 4) * Math.cos(rad)} y2={cy + (ro + 4) * Math.sin(rad)}
                stroke="white" strokeWidth="2"
              />
            );
          })}

          {/* Needle Group with clean SVG transform */}
          <g transform={`translate(${cx}, ${cy}) rotate(${needleRotation})`}
             style={{ transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
            {/* Needle tail */}
            <line x1="0" y1="0" x2="0" y2="16"
              stroke={cat.color} strokeWidth="3" strokeLinecap="round" opacity="0.5"/>
            {/* Main needle */}
            <line x1="0" y1="0" x2="0" y2={-nl}
              stroke={cat.color} strokeWidth="4" strokeLinecap="round"
              filter="url(#needle-shadow)"/>
          </g>

          {/* Pivot cap */}
          <circle cx={cx} cy={cy} r={12} fill={cat.color}/>
          <circle cx={cx} cy={cy} r={6}  fill="white"/>

          {/* Category Label below pivot */}
          <text x={cx} y={cy + 30} textAnchor="middle"
            fontSize="14" fontWeight="800" fill={cat.color} fontFamily="Inter, sans-serif">
            {predicted}
          </text>
        </svg>

        {/* Legend pills */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {CAT.map(c => (
            <span key={c.name} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: '0.72rem',
              color: c.name === predicted ? c.color : '#9ca3af',
              fontWeight: c.name === predicted ? 700 : 500,
              padding: '2px 6px',
              borderRadius: 4,
              background: c.name === predicted ? `${c.color}15` : 'transparent',
              transition: 'all 0.2s',
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: 2,
                background: c.color,
                opacity: c.name === predicted ? 1 : 0.35,
                display: 'inline-block',
              }}/>
              {c.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
