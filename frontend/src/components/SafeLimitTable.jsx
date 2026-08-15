import React, { useState } from 'react';

// CPCB India AQI bucket limits (µg/m³ / mg/m³)
const LIMITS = [
  { key:'PM2.5', label:'PM2.5', unit:'µg/m³', cpcbGood:30,  cpcbMod:60,  who:15  },
  { key:'PM10',  label:'PM10',  unit:'µg/m³', cpcbGood:50,  cpcbMod:100, who:45  },
  { key:'NO2',   label:'NO2',   unit:'µg/m³', cpcbGood:40,  cpcbMod:80,  who:25  },
  { key:'SO2',   label:'SO2',   unit:'µg/m³', cpcbGood:40,  cpcbMod:80,  who:40  },
  { key:'CO',    label:'CO',    unit:'mg/m³', cpcbGood:1,   cpcbMod:4,   who:4   },
  { key:'O3',    label:'O3',    unit:'µg/m³', cpcbGood:50,  cpcbMod:100, who:100 },
  { key:'NH3',   label:'NH3',   unit:'µg/m³', cpcbGood:200, cpcbMod:400, who:null},
  { key:'NOx',   label:'NOx',   unit:'ppb',   cpcbGood:40,  cpcbMod:80,  who:null},
  { key:'NO',    label:'NO',    unit:'µg/m³', cpcbGood:40,  cpcbMod:80,  who:null},
];

function status(val, cpcbGood, cpcbMod) {
  if (val <= cpcbGood)      return { label:'Within Good',  color:'#10b981', bg:'#d1fae5' };
  if (val <= cpcbMod)       return { label:'Moderate',     color:'#f59e0b', bg:'#fef3c7' };
  if (val <= cpcbMod * 1.5) return { label:'Poor',         color:'#f97316', bg:'#ffedd5' };
  return                           { label:'Very High',    color:'#ef4444', bg:'#fee2e2' };
}

export default function SafeLimitTable({ inputValues }) {
  const [hovered, setHovered] = useState(null);
  if (!inputValues || Object.keys(inputValues).length === 0) return null;

  const rows = LIMITS.filter(l => inputValues[l.key] !== undefined && inputValues[l.key] !== '');

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Pollutant vs Safe Limits</div>
          <div className="card-subtitle">Your reading compared to CPCB "Good" and WHO 2021 guidelines</div>
        </div>
      </div>
      <div className="card-body" style={{ padding:'14px 20px' }}>

        {/* Column headers */}
        <div style={{
          display:'grid',
          gridTemplateColumns:'80px 60px 1fr 80px 70px',
          gap:'0 10px',
          padding:'0 10px 8px',
          borderBottom:'1px solid #f1f5f9',
          fontSize:'0.67rem', fontWeight:700, color:'#9ca3af',
          textTransform:'uppercase', letterSpacing:'0.05em',
        }}>
          <span>Pollutant</span>
          <span style={{textAlign:'right'}}>Reading</span>
          <span>vs CPCB Good limit</span>
          <span style={{textAlign:'center'}}>Status</span>
          <span style={{textAlign:'right'}}>WHO Guide</span>
        </div>

        {rows.map((l, i) => {
          const val  = Number(inputValues[l.key]);
          const st   = status(val, l.cpcbGood, l.cpcbMod);
          const pct  = Math.min(100, (val / (l.cpcbMod * 2)) * 100);
          const goodPct = Math.min(100, (l.cpcbGood / (l.cpcbMod * 2)) * 100);
          const isHov = hovered === i;

          return (
            <div key={l.key}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{
                display:'grid',
                gridTemplateColumns:'80px 60px 1fr 80px 70px',
                gap:'0 10px',
                alignItems:'center',
                padding:'9px 10px',
                borderRadius:7,
                background: isHov ? '#f9fafb' : 'transparent',
                transition:'background 0.15s',
                marginBottom:2,
              }}
            >
              {/* Name */}
              <div style={{ fontSize:'0.82rem', fontWeight:600, color:'#111827' }}>{l.label}</div>

              {/* Value */}
              <div style={{
                textAlign:'right', fontSize:'0.86rem',
                fontWeight:700, color: st.color,
              }}>
                {val % 1 === 0 ? val : val.toFixed(1)}
                <div style={{ fontSize:'0.67rem', color:'#9ca3af', fontWeight:400 }}>{l.unit}</div>
              </div>

              {/* Bar track */}
              <div style={{ position:'relative', height:14 }}>
                {/* Full track */}
                <div style={{
                  position:'absolute', left:0, right:0, top:4, bottom:4,
                  background:'#f1f5f9', borderRadius:4,
                }}/>
                {/* CPCB Good limit line */}
                <div style={{
                  position:'absolute', left:`${goodPct}%`, top:0, bottom:0,
                  width:2, background:'#10b981', borderRadius:1, zIndex:1,
                }}/>
                {/* Value bar */}
                <div style={{
                  position:'absolute', left:0, top:4, bottom:4,
                  width:`${pct}%`, background:st.color,
                  borderRadius:4, opacity:0.85,
                  transition:'width 0.6s cubic-bezier(0.4,0,0.2,1)',
                }}/>
              </div>

              {/* Status badge */}
              <div style={{
                textAlign:'center', fontSize:'0.68rem', fontWeight:700,
                color: st.color, background: st.bg,
                padding:'3px 8px', borderRadius:10,
              }}>
                {st.label}
              </div>

              {/* WHO guide */}
              <div style={{
                textAlign:'right', fontSize:'0.76rem',
                color: '#6b7280', fontWeight:500,
              }}>
                {l.who !== null ? `${l.who} ${l.unit}` : '—'}
              </div>
            </div>
          );
        })}

        <div style={{ marginTop:10, fontSize:'0.7rem', color:'#9ca3af', lineHeight:1.6 }}>
          Green tick mark indicates the CPCB "Good" threshold.
          WHO guidelines reflect the 2021 Global Air Quality Guidelines (24-hour averages).
        </div>
      </div>
    </div>
  );
}
