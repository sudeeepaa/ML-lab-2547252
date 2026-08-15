import React from 'react';

// CPCB "Good" threshold (for 100% reference on gauge)
const LIMITS = {
  'PM2.5': { max: 250, safe: 30,  unit: 'µg/m³', label: 'PM2.5' },
  'PM10':  { max: 400, safe: 50,  unit: 'µg/m³', label: 'PM10'  },
  'NO2':   { max: 200, safe: 40,  unit: 'µg/m³', label: 'NO2'   },
  'SO2':   { max: 150, safe: 40,  unit: 'µg/m³', label: 'SO2'   },
  'CO':    { max: 10,  safe: 1,   unit: 'mg/m³', label: 'CO'    },
  'O3':    { max: 200, safe: 50,  unit: 'µg/m³', label: 'O3'    },
  'NH3':   { max: 300, safe: 200, unit: 'µg/m³', label: 'NH3'   },
  'NOx':   { max: 250, safe: 40,  unit: 'ppb',   label: 'NOx'   },
  'NO':    { max: 150, safe: 40,  unit: 'µg/m³', label: 'NO'    },
};

const SHOW_KEYS = ['PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'O3'];

function getColor(frac) {
  if (frac < 0.35) return { stroke: '#10b981', light: '#d1fae5', label: 'Good' };
  if (frac < 0.65) return { stroke: '#f59e0b', light: '#fef3c7', label: 'Elevated' };
  if (frac < 0.85) return { stroke: '#f97316', light: '#ffedd5', label: 'High' };
  return { stroke: '#ef4444', light: '#fee2e2', label: 'Critical' };
}

// 270° arc gauge using stroke-dasharray on a circle
// Arc runs from 135° to 405° (bottom-left to bottom-right through top)
function ArcGauge({ name, value, max, safe, unit }) {
  const frac = Math.min(1, Math.max(0, value / max));
  const theme = getColor(frac);

  const cx = 52, cy = 52, r = 36;
  const circ = 2 * Math.PI * r;
  const arcLen = circ * 0.75;          // 270° = 75% of full circle
  const filled = arcLen * frac;
  const gap = circ - filled;

  const safeFrac = Math.min(1, safe / max);
  const safeArcLen = arcLen * safeFrac;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      background: '#ffffff',
      border: '1px solid #e5e7eb',
      borderRadius: 12,
      padding: '16px 14px 12px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      minWidth: 108,
    }}>
      <svg width="104" height="88" viewBox="0 0 104 88">
        <defs>
          <linearGradient id={`grad-${name}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.stroke} stopOpacity="0.6" />
            <stop offset="100%" stopColor={theme.stroke} />
          </linearGradient>
        </defs>

        {/* Background track */}
        <circle cx={cx} cy={cy} r={r} fill="none"
          stroke="#f3f4f6" strokeWidth="9"
          strokeDasharray={`${arcLen} ${circ - arcLen}`}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
        />

        {/* Safe limit tick */}
        <circle cx={cx} cy={cy} r={r} fill="none"
          stroke="#10b981"
          strokeWidth="3"
          strokeDasharray={`2 ${circ - 2}`}
          strokeDashoffset={-safeArcLen + 1}
          strokeLinecap="butt"
          transform={`rotate(135 ${cx} ${cy})`}
          opacity={0.7}
        />

        {/* Filled arc */}
        <circle cx={cx} cy={cy} r={r} fill="none"
          stroke={`url(#grad-${name})`}
          strokeWidth="9"
          strokeDasharray={`${filled} ${gap}`}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.4,0,0.2,1)' }}
        />

        {/* Value */}
        <text x={cx} y={cy - 4} textAnchor="middle"
          fontSize="14" fontWeight="800" fill="#111827" fontFamily="Inter,sans-serif">
          {typeof value === 'number' ? (value % 1 === 0 ? value : value.toFixed(1)) : value}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle"
          fontSize="9" fill="#9ca3af" fontFamily="Inter,sans-serif">
          {unit}
        </text>
      </svg>

      {/* Label and status */}
      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginTop: 0 }}>{name}</div>
      <div style={{
        marginTop: 5,
        fontSize: '0.66rem', fontWeight: 700,
        color: theme.stroke,
        background: theme.light,
        padding: '2px 8px', borderRadius: 10,
      }}>
        {theme.label}
      </div>
    </div>
  );
}

export default function PollutantGauges({ inputValues }) {
  if (!inputValues || Object.keys(inputValues).length === 0) return null;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Pollutant Level Gauges</div>
          <div className="card-subtitle">Current readings vs CPCB monitoring range — green tick marks the "Good" threshold</div>
        </div>
      </div>
      <div className="card-body">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
          gap: 12,
        }}>
          {SHOW_KEYS.filter(k => inputValues[k] !== undefined).map(k => {
            const lim = LIMITS[k];
            return (
              <ArcGauge
                key={k}
                name={lim.label}
                value={inputValues[k]}
                max={lim.max}
                safe={lim.safe}
                unit={lim.unit}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
