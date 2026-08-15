import React, { useState } from 'react';

const GROUPS = [
  { id:'general',  label:'General Public',           icon:'P' },
  { id:'children', label:'Children & Pregnant Women', icon:'C' },
  { id:'elderly',  label:'Elderly (60+)',             icon:'E' },
  { id:'outdoor',  label:'Outdoor Workers',           icon:'W' },
];

const ADVICE = {
  Good: {
    color:'#10b981', bg:'#ecfdf5', border:'#a7f3d0',
    general:  'Air quality is good. Enjoy outdoor activities freely.',
    children: 'Safe for outdoor play and physical activity.',
    elderly:  'No restrictions — good day for walks and parks.',
    outdoor:  'No protective measures needed. Normal work conditions.',
    mask:'Not required', activity:'All activities safe',
  },
  Satisfactory: {
    color:'#84cc16', bg:'#f7fee7', border:'#d9f99d',
    general:  'Air quality is acceptable. Sensitive individuals may experience minor effects.',
    children: 'Short outdoor activity is fine. Avoid prolonged strenuous exercise.',
    elderly:  'Limit prolonged outdoor exertion if you experience discomfort.',
    outdoor:  'Normal work. Take short breaks in well-ventilated areas.',
    mask:'Optional for sensitive persons', activity:'Moderate activities safe',
  },
  Moderate: {
    color:'#f59e0b', bg:'#fffbeb', border:'#fde68a',
    general:  'Members of sensitive groups may experience health effects. Limit prolonged outdoor exertion.',
    children: 'Reduce prolonged outdoor activity. Keep recess periods shorter than usual.',
    elderly:  'Avoid prolonged outdoor activity. Stay indoors with windows closed if possible.',
    outdoor:  'Take frequent breaks indoors. Stay hydrated. Consider a mask (N95).',
    mask:'Recommended for sensitive groups', activity:'Light activities only',
  },
  Poor: {
    color:'#f97316', bg:'#fff7ed', border:'#fed7aa',
    general:  'Everyone may experience health effects. Limit outdoor exposure. Keep windows closed.',
    children: 'No outdoor play. Keep children indoors. Use air purifiers if available.',
    elderly:  'Stay indoors. Avoid all outdoor activity. Use N95 mask if going out.',
    outdoor:  'Wear N95/P100 respirator. Limit hours outdoors. Report discomfort to supervisor.',
    mask:'Required (N95 minimum)', activity:'Avoid strenuous outdoor activity',
  },
  'Very Poor': {
    color:'#ef4444', bg:'#fef2f2', border:'#fecaca',
    general:  'Health alert! Everyone is likely to be affected. Avoid outdoor activities.',
    children: 'School outdoor activities must be cancelled. Ensure indoor air filtration.',
    elderly:  'Remain indoors. Use prescribed inhalers/medication. Seek medical advice if symptomatic.',
    outdoor:  'Stop outdoor work if possible. Full face respirator required. Limit to 2 hr shifts.',
    mask:'Mandatory (N95/P100)', activity:'All outdoor activities cancelled',
  },
  Severe: {
    color:'#7c3aed', bg:'#f5f3ff', border:'#ddd6fe',
    general:  'Emergency health warning! Entire population at serious risk. Stay indoors.',
    children: 'Absolute indoor confinement. Emergency measures. Schools should close.',
    elderly:  'Medical emergency risk. Continuous indoor stay. Call doctor if breathless.',
    outdoor:  'Outdoor work must cease completely. Emergency protocol active.',
    mask:'Full respirator + seal check', activity:'No outdoor activities under any circumstances',
  },
};

export default function SensitiveGroups({ predicted }) {
  const [active, setActive] = useState('general');
  if (!predicted) return null;

  const adv = ADVICE[predicted] || ADVICE['Moderate'];
  const grp = GROUPS.find(g => g.id === active);

  return (
    <div className="card" style={{ borderTop:`3px solid ${adv.color}` }}>
      <div className="card-header">
        <div>
          <div className="card-title">Population Health Advisory</div>
          <div className="card-subtitle">Recommended actions for each group under current conditions</div>
        </div>
        <span style={{
          fontSize:'0.72rem', fontWeight:700,
          color: adv.color, background: adv.bg,
          border:`1px solid ${adv.border}`,
          padding:'4px 12px', borderRadius:12,
        }}>
          {predicted}
        </span>
      </div>
      <div className="card-body" style={{ padding:'14px 20px' }}>

        {/* Group tabs */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, marginBottom:16 }}>
          {GROUPS.map(g => (
            <button key={g.id}
              onClick={() => setActive(g.id)}
              style={{
                padding:'8px 6px', borderRadius:7, cursor:'pointer',
                border: active===g.id ? `2px solid ${adv.color}` : '2px solid #e5e7eb',
                background: active===g.id ? adv.bg : 'white',
                color: active===g.id ? adv.color : '#6b7280',
                fontFamily:'Inter,sans-serif',
                fontSize:'0.73rem', fontWeight: active===g.id ? 700 : 400,
                transition:'all 0.15s',
                textAlign:'center', lineHeight:1.4,
              }}>
              <div style={{
                width:28, height:28, borderRadius:'50%', margin:'0 auto 5px',
                background: active===g.id ? adv.color : '#f3f4f6',
                color: active===g.id ? 'white' : '#9ca3af',
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:'0.8rem', fontWeight:700,
              }}>
                {g.icon}
              </div>
              {g.label}
            </button>
          ))}
        </div>

        {/* Advice panel */}
        <div style={{
          background: adv.bg,
          border: `1px solid ${adv.border}`,
          borderRadius:10, padding:'14px 16px',
          animation:'fadeIn 0.2s ease',
        }}>
          <p style={{ fontSize:'0.85rem', color:'#1f2937', lineHeight:1.7, margin:'0 0 12px' }}>
            {adv[active]}
          </p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginTop:8 }}>
            <div style={{
              background:'white', borderRadius:8, padding:'10px 12px',
              border:`1px solid ${adv.border}`,
            }}>
              <div style={{ fontSize:'0.68rem', fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:4 }}>
                Mask Guidance
              </div>
              <div style={{ fontSize:'0.79rem', fontWeight:700, color: adv.color }}>
                {adv.mask}
              </div>
            </div>
            <div style={{
              background:'white', borderRadius:8, padding:'10px 12px',
              border:`1px solid ${adv.border}`,
            }}>
              <div style={{ fontSize:'0.68rem', fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:4 }}>
                Activity Level
              </div>
              <div style={{ fontSize:'0.79rem', fontWeight:700, color: adv.color }}>
                {adv.activity}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
