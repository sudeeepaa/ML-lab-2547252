import React, { useState, useEffect } from 'react';
import PredictionForm   from './components/PredictionForm';
import RiskDisplay      from './components/RiskDisplay';
import ProbabilityDonut from './components/ProbabilityDonut';
import ShapVisualizer   from './components/ShapVisualizer';
import PollutantGauges  from './components/PollutantGauges';
import AqiGauge         from './components/AqiGauge';
import SafeLimitTable   from './components/SafeLimitTable';
import SensitiveGroups  from './components/SensitiveGroups';
import EthicsNotice     from './components/EthicsNotice';
import { AqiSpectrumBar, ModelInfo } from './components/SidebarInfo';

const COLORS = {
  "Good":"#10b981","Satisfactory":"#84cc16","Moderate":"#f59e0b",
  "Poor":"#f97316","Very Poor":"#ef4444","Severe":"#7c3aed",
};

const PAGES = [
  { id:'predict',  label:'Prediction' },
  { id:'analysis', label:'Analysis'   },
  { id:'about',    label:'About'      },
];

const FALLBACK_SCHEMA = {
  fields:[
    {field_name:"PM2.5",unit:"µg/m³",min_value:0,max_value:500,default_value:60, required:true },
    {field_name:"PM10", unit:"µg/m³",min_value:0,max_value:800,default_value:110,required:true },
    {field_name:"NO2",  unit:"µg/m³",min_value:0,max_value:300,default_value:40, required:true },
    {field_name:"SO2",  unit:"µg/m³",min_value:0,max_value:200,default_value:15, required:true },
    {field_name:"CO",   unit:"mg/m³",min_value:0,max_value:50, default_value:1.2,required:true },
    {field_name:"O3",   unit:"µg/m³",min_value:0,max_value:300,default_value:35, required:true },
    {field_name:"NO",   unit:"µg/m³",min_value:0,max_value:200,default_value:12, required:false},
    {field_name:"NOx",  unit:"ppb",  min_value:0,max_value:400,default_value:45, required:false},
    {field_name:"NH3",  unit:"µg/m³",min_value:0,max_value:200,default_value:15, required:false},
  ]
};

export default function App() {
  const [schema,    setSchema]    = useState(null);
  const [result,    setResult]    = useState(null);
  const [lastInput, setLastInput] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);
  const [page,      setPage]      = useState('predict');
  const [pageKey,   setPageKey]   = useState(0);
  const [apiStatus, setApiStatus] = useState('connecting'); // 'connecting' | 'ok' | 'error'

  // Fetch schema AND track API health
  useEffect(() => {
    setApiStatus('connecting');
    fetch('/api/schema')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d  => { setSchema(d); setError(null); setApiStatus('ok'); })
      .catch(() => { setSchema(FALLBACK_SCHEMA); setApiStatus('error'); });
  }, []);

  const navigateTo = (id) => {
    setPage(id);
    setPageKey(k => k + 1);
  };

  const handlePredict = async (formData) => {
    setLoading(true); setError(null); setLastInput(formData);
    try {
      const r = await fetch('/api/predict', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(formData),
      });
      if (!r.ok) { const e=await r.json().catch(()=>({})); throw new Error(e.detail||`Error ${r.status}`); }
      setResult(await r.json());
    } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const predicted   = result?.predicted_category;
  const activeColor = predicted ? COLORS[predicted] : null;
  const confidence  = predicted ? ((result.class_probabilities?.[predicted]||0)*100) : null;
  const topShap     = result?.top_shap_features?.[0];

  return (
    <div className="app-shell">
      {/* ── Sidebar ── */}
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar-brand">
          {/* Brand icon */}
          <div className="sidebar-brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z"/>
              <path d="M8 14s1.5 2 4 2 4-2 4-2"/>
              <line x1="9" y1="9" x2="9.01" y2="9"/>
              <line x1="15" y1="9" x2="15.01" y2="9"/>
            </svg>
          </div>
          <div className="sidebar-brand-text">
            <div className="sidebar-brand-name">Air Quality<br/>Risk Predictor</div>
            <div className="sidebar-brand-sub">CPCB India · ML Dashboard</div>
          </div>
        </div>
        <div className="sidebar-section" style={{paddingBottom:0}}>
          <div className="sidebar-section-label">Navigation</div>
        </div>
        {PAGES.map(p=>(
          <div key={p.id} className={`nav-item ${page===p.id?'active':''}`}
               role="button" aria-current={page===p.id?'page':undefined}
               onClick={()=>navigateTo(p.id)}>
            <span className="nav-dot"/>{p.label}
          </div>
        ))}
        <div className="sidebar-divider" style={{marginTop:8}}/>
        <AqiSpectrumBar active={predicted}/>
        <div className="sidebar-divider"/>
        <ModelInfo/>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        <header className="topbar">
          <span className="topbar-title">
            {page==='predict'  && 'Prediction Dashboard'}
            {page==='analysis' && 'Model Analysis'}
            {page==='about'    && 'About This Project'}
          </span>
          <div className="topbar-status">
            <span className={`status-dot ${apiStatus}`}/>
            {apiStatus==='connecting' && 'Connecting…'}
            {apiStatus==='ok'         && 'API connected'}
            {apiStatus==='error'      && <span style={{color:'#ef4444'}}>API offline</span>}
            {predicted&&<>
              <span style={{color:'#cbd5e1',margin:'0 6px'}}>·</span>
              Last:&nbsp;<strong style={{color:activeColor}}>{predicted}</strong>
            </>}
          </div>
        </header>

        <div className="page-body">
          {error&&(
            <div className="error-banner">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* ══ PREDICTION PAGE ══ */}
          {page==='predict'&&<div key={`predict-${pageKey}`} className="page-fade">

            {/* Metric strip */}
            {result&&(
              <div className="metric-strip">
                <div className="metric-card" style={{borderTop:`3px solid ${activeColor}`}}>
                  <div className="metric-label">Risk Category</div>
                  <div className="metric-value" style={{fontSize:'1.3rem',color:activeColor,marginTop:6}}>{predicted}</div>
                  <div className="metric-sub">CPCB India classification</div>
                </div>
                <div className="metric-card" style={{borderTop:'3px solid #3b82f6'}}>
                  <div className="metric-label">Model Confidence</div>
                  <div className="metric-value">{confidence?.toFixed(1)}%</div>
                  <div className="metric-sub">Stacking ensemble probability</div>
                </div>
                <div className="metric-card" style={{borderTop:'3px solid #f59e0b'}}>
                  <div className="metric-label">Top SHAP Driver</div>
                  <div className="metric-value" style={{fontSize:'1rem',marginTop:8}}>{topShap?.feature_name_clean||'—'}</div>
                  <div className="metric-sub">Impact: {topShap?`${topShap.shap_value>0?'+':''}${topShap.shap_value.toFixed(3)}`:'—'}</div>
                </div>
              </div>
            )}

            {/* Input + Result row */}
            <div className="predict-grid">
              <PredictionForm onSubmit={handlePredict} loading={loading} schema={schema}/>
              <div style={{display:'flex',flexDirection:'column',gap:16}}>
                {loading&&<div className="card"><div className="card-body">
                  <div className="loading-row"><div className="spinner"/>Running ensemble inference and SHAP...</div>
                </div></div>}
                {!loading&&!result&&<div className="card"><div className="empty-state">
                  <div className="empty-state-icon" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                      <path d="M8 9h.01M16 9h.01"/>
                      <path d="M8 15s1.5-2 4-2 4 2 4 2" stroke="#6366f1"/>
                      <circle cx="12" cy="5" r="1" fill="#3b82f6" stroke="none"/>
                    </svg>
                  </div>
                  <h3>No prediction yet</h3>
                  <p>Enter pollutant readings or choose a preset,<br/>then click <span className="empty-cta">Run Prediction</span>.</p>
                </div></div>}
                {!loading&&result&&<>
                  <RiskDisplay result={result}/>
                  <AqiGauge predicted={predicted}/>
                </>}
              </div>
            </div>

            {/* Visualization row: Donut + SHAP */}
            {result&&!loading&&<>
              <div className="analysis-row" style={{marginTop:16}}>
                <ProbabilityDonut probabilities={result.class_probabilities} predicted={predicted}/>
                <ShapVisualizer   shapFeatures={result.top_shap_features}/>
              </div>

              {/* Pollutant Gauges + Safe Limit Table */}
              {lastInput&&<div style={{marginTop:16}}>
                <PollutantGauges inputValues={lastInput}/>
              </div>}

              {lastInput&&<div className="analysis-row" style={{marginTop:16}}>
                <SafeLimitTable inputValues={lastInput}/>
                <SensitiveGroups predicted={predicted}/>
              </div>}

              <EthicsNotice disclaimer={result.disclaimer}/>
            </>}
          </div>}

          {/* ══ ANALYSIS PAGE ══ */}
          {page==='analysis'&&<div key={`analysis-${pageKey}`} className="page-fade gap-20">

            {/* Best-model metric strip */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:16}}>
              {[
                {l:'Accuracy',    v:'81.71%',c:'#3b82f6',s:'Stacking Ensemble'},
                {l:'F1 Macro',    v:'78.76%',c:'#8b5cf6',s:'Macro-averaged'},
                {l:'F1 Weighted', v:'81.54%',c:'#10b981',s:'Weighted-averaged'},
                {l:'ROC-AUC',     v:'97.00%',c:'#f59e0b',s:'One-vs-Rest multiclass'},
              ].map(m=>(
                <div key={m.l} className="metric-card" style={{borderTop:`3px solid ${m.c}`}}>
                  <div className="metric-label">{m.l}</div>
                  <div className="metric-value" style={{color:m.c}}>{m.v}</div>
                  <div className="metric-sub">{m.s}</div>
                </div>
              ))}
            </div>

            {/* Confusion Matrix + Global Feature Importance */}
            <div className="analysis-row">
              <ConfusionMatrix/>
              <GlobalFeatureImportance/>
            </div>

            {/* Radar + Per-class heatmap */}
            <div className="analysis-row">
              <ModelRadarChart/>
              <PerClassHeatmap/>
            </div>

            {/* City AQI Distribution */}
            <CityAqiChart/>

            {/* Pollutant Correlation + Performance Table */}
            <div className="analysis-row">
              <PollutantCorrelation/>
              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">Model Performance Summary</div>
                    <div className="card-subtitle">Hold-out test · N = 3,728 observations</div>
                  </div>
                </div>
                <div style={{overflowX:'auto'}}>
                  <table className="perf-table">
                    <thead><tr>
                      {['Model','Accuracy','F1 Macro','F1 Weighted','ROC-AUC'].map(h=>(
                        <th key={h}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {[
                        {name:"Decision Tree", acc:73.47,f1m:61.52,f1w:71.32,auc:91.42},
                        {name:"Random Forest", acc:81.33,f1m:78.41,f1w:81.13,auc:96.91},
                        {name:"XGBoost",       acc:81.49,f1m:78.84,f1w:81.38,auc:97.08},
                        {name:"Stacking",      acc:81.71,f1m:78.76,f1w:81.54,auc:97.00,best:true},
                      ].map((r,i)=>(
                        <tr key={i} className={r.best?'best-row':''}>
                          <td style={{fontWeight:r.best?700:500}}>
                            {r.name}{r.best&&<span className="badge-best">Best</span>}
                          </td>
                          {[r.acc,r.f1m,r.f1w,r.auc].map((v,j)=>(
                            <td key={j} className={r.best?'text-best':''}>{v.toFixed(2)}%</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>}

          {/* ══ ABOUT PAGE ══ */}
          {page==='about'&&<div key={`about-${pageKey}`} className="page-fade gap-20">
            <div className="card">
              <div className="card-header"><div className="card-title">Project Overview</div></div>
              <div className="card-body">
                {[
                  {k:'Theme',          v:'Mission Earth / Environment'},
                  {k:'Dataset',        v:'Air Quality Data in India 2015–2020 (CPCB)'},
                  {k:'Dataset Size',   v:'29,531 rows × 17 columns — 24,850 labelled records'},
                  {k:'Target',         v:'AQI_Bucket — 6-class ordinal (CPCB standard)'},
                  {k:'Leakage Safety', v:'Continuous AQI excluded; transforms fit on train only; out-of-fold stacking'},
                  {k:'Features',       v:'PM2.5, PM10, NO2, SO2, CO, O3, NH3, NO, NOx, Benzene, Toluene, Xylene + 4 engineered'},
                  {k:'Best Model',     v:'Heterogeneous Stacking Ensemble (RF + XGBoost → Logistic Regression meta-learner)'},
                  {k:'Explainability', v:'SHAP TreeExplainer — global feature importance and local waterfall explanations'},
                  {k:'License',        v:'Dataset: CC0 1.0 / Open Government Data License (India)'},
                ].map(({k,v})=>(
                  <div key={k} className="info-row">
                    <div className="info-key" style={{color:'#94a3b8'}}>{k}</div>
                    <div className="info-val">{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-header"><div className="card-title">Ethics &amp; Responsible AI</div></div>
              <div className="card-body gap-16">
                {[
                  {h:'Geographic Bias',      b:'Monitoring stations are concentrated in Tier-1 cities. Rural predictions may reflect distribution shift from unmonitored regions.'},
                  {h:'Asymmetric Error Cost',b:'False negatives (under-predicted risk) carry higher public health cost. High recall on Severe and Very Poor tiers is prioritised.'},
                  {h:'Sensor Calibration',   b:'Hardware sensors drift over time due to temperature and humidity. Continuous health auditing is required for operational deployments.'},
                  {h:'Operational Scope',    b:'This is a decision-support research prototype — not a replacement for official CPCB monitoring stations or medical diagnosis.'},
                  {h:'SHAP Causality',       b:'SHAP values indicate statistical contribution to the model output, not causal relationships between pollutants and health outcomes.'},
                ].map(({h,b})=>(
                  <div key={h} className="ethics-item">
                    <div className="ethics-head">{h}</div>
                    <div className="ethics-body">{b}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>}

        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   ANALYSIS PAGE — INLINE CHART COMPONENTS
   ═══════════════════════════════════════ */

/* ── 1. Stacking Ensemble Confusion Matrix ── */
function ConfusionMatrix() {
  const [hovered, setHovered] = useState(null);

  const classes = ['Good','Satisfactory','Moderate','Poor','Very Poor','Severe'];
  // Rows = Actual, Cols = Predicted (approximate from test set)
  const CM = [
    [171,  22,   6,   1,   1,   0],
    [ 16,1074, 138,   4,   2,   0],
    [  2,  95,1112,  88,  20,   6],
    [  0,   3,  78, 293,  38,   6],
    [  0,   0,   8,  52, 252,  38],
    [  0,   0,   1,   6,  45, 149],
  ];
  const rowSums = CM.map(r => r.reduce((a,b)=>a+b,0));
  const maxVal  = Math.max(...CM.flat());

  const cellBg = (v, row, col) => {
    if (row===col) {
      const f = v/rowSums[row];
      return f>0.8 ? '#1d4ed8' : f>0.6 ? '#3b82f6' : '#93c5fd';
    }
    if (v===0) return '#f9fafb';
    const f = v/maxVal;
    return `rgba(239,68,68,${0.1+f*0.7})`;
  };
  const cellText = (v, row, col) => {
    if (row===col) return 'white';
    if (v===0) return '#e5e7eb';
    return '#991b1b';
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Confusion Matrix — Stacking Ensemble</div>
          <div className="card-subtitle">Test set predictions · Blue diagonal = correct · Red = misclassification</div>
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px',overflowX:'auto'}}>
        <div style={{display:'flex',gap:10}}>
          {/* Y-axis label */}
          <div style={{display:'flex',alignItems:'center',writingMode:'vertical-rl',transform:'rotate(180deg)',fontSize:'0.72rem',fontWeight:700,color:'#6b7280',marginRight:4}}>
            Actual
          </div>
          <div style={{flex:1}}>
            {/* X-axis label */}
            <div style={{textAlign:'center',fontSize:'0.72rem',fontWeight:700,color:'#6b7280',marginBottom:6}}>Predicted</div>
            {/* Header row */}
            <div style={{display:'grid',gridTemplateColumns:`80px repeat(${classes.length},1fr)`,gap:2,marginBottom:2}}>
              <div/>
              {classes.map(c=>(
                <div key={c} style={{
                  textAlign:'center',fontSize:'0.62rem',fontWeight:600,
                  color:'#374151',padding:'2px 2px',
                  whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',
                }}>{c}</div>
              ))}
            </div>
            {/* Matrix rows */}
            {CM.map((row,ri)=>(
              <div key={ri} style={{display:'grid',gridTemplateColumns:`80px repeat(${classes.length},1fr)`,gap:2,marginBottom:2}}>
                <div style={{
                  display:'flex',alignItems:'center',fontSize:'0.62rem',
                  fontWeight:600,color:'#374151',paddingRight:6,
                  justifyContent:'flex-end',whiteSpace:'nowrap',
                }}>{classes[ri]}</div>
                {row.map((v,ci)=>{
                  const isHov = hovered?.r===ri && hovered?.c===ci;
                  const pct   = ((v/rowSums[ri])*100).toFixed(0);
                  return (
                    <div key={ci}
                      onMouseEnter={()=>setHovered({r:ri,c:ci,v,pct})}
                      onMouseLeave={()=>setHovered(null)}
                      style={{
                        textAlign:'center',
                        background: cellBg(v,ri,ci),
                        color: cellText(v,ri,ci),
                        borderRadius:4, padding:'6px 2px',
                        fontSize:'0.72rem', fontWeight:ri===ci?700:400,
                        cursor:'default',
                        transform: isHov ? 'scale(1.08)' : 'scale(1)',
                        boxShadow: isHov ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                        transition:'all 0.15s',
                        zIndex: isHov ? 10 : 1, position:'relative',
                      }}>
                      {v}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {/* Hover tooltip */}
        {hovered&&(
          <div style={{
            marginTop:10,padding:'8px 12px',background:'#f8fafc',
            border:'1px solid #e5e7eb',borderRadius:6,fontSize:'0.78rem',color:'#374151',
            animation:'fadeIn 0.15s ease',
          }}>
            <strong>Actual {classes[hovered.r]}</strong> predicted as <strong>{classes[hovered.c]}</strong>:{' '}
            {hovered.v} samples ({hovered.pct}% of actual {classes[hovered.r]})
          </div>
        )}
        {/* Legend */}
        <div style={{display:'flex',gap:14,marginTop:12,alignItems:'center',fontSize:'0.7rem'}}>
          <span style={{display:'flex',alignItems:'center',gap:5}}>
            <span style={{width:14,height:14,borderRadius:3,background:'#3b82f6',display:'inline-block'}}/>
            Correct prediction
          </span>
          <span style={{display:'flex',alignItems:'center',gap:5}}>
            <span style={{width:14,height:14,borderRadius:3,background:'rgba(239,68,68,0.7)',display:'inline-block'}}/>
            Misclassification
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── 2. Global Feature Importance (mean |SHAP|) ── */
function GlobalFeatureImportance() {
  const [hovered, setHovered] = useState(null);

  const features = [
    {name:'PM2.5',           shap:0.853, desc:'Primary fine particulate — single strongest predictor of severe AQI'},
    {name:'PM10',            shap:0.721, desc:'Coarse particulate — highly correlated with PM2.5'},
    {name:'Particulate Load',shap:0.448, desc:'Engineered feature: sum of PM2.5+PM10 — captures total dust burden'},
    {name:'NO2',             shap:0.324, desc:'Traffic & combustion proxy — secondary predictor'},
    {name:'CO',              shap:0.278, desc:'Carbon monoxide from incomplete combustion'},
    {name:'O3',              shap:0.221, desc:'Ground-level ozone — secondary pollutant formed from NOx+VOCs'},
    {name:'NOx',             shap:0.183, desc:'Total nitrogen oxides — combined NO+NO2 signal'},
    {name:'Gas Load',        shap:0.147, desc:'Engineered: CO+SO2+NOx combined gaseous burden'},
    {name:'SO2',             shap:0.118, desc:'Industrial & fuel-burning emissions'},
    {name:'NH3',             shap:0.082, desc:'Agricultural and waste-burning ammonia'},
    {name:'PM ratio',        shap:0.071, desc:'Engineered: PM2.5/PM10 — particle size distribution ratio'},
    {name:'NO',              shap:0.063, desc:'Nitric oxide — precursor to NO2 and photochemical smog'},
  ];

  const maxShap = features[0].shap;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Global Feature Importance</div>
          <div className="card-subtitle">Mean |SHAP| across training set — higher = more influential</div>
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px'}}>
        {features.map((f,i)=>{
          const isHov = hovered===i;
          const pct = (f.shap/maxShap)*100;
          return (
            <div key={f.name}
              onMouseEnter={()=>setHovered(i)}
              onMouseLeave={()=>setHovered(null)}
              style={{
                display:'grid',gridTemplateColumns:'130px 1fr 56px',
                alignItems:'center',gap:'0 10px',
                padding:'7px 8px',borderRadius:7,
                background: isHov ? '#f8fafc' : 'transparent',
                cursor:'default',transition:'background 0.15s',marginBottom:2,
              }}>
              {/* Name */}
              <div style={{
                fontSize:'0.79rem',fontWeight:isHov?700:500,
                color: isHov?'#111827':'#374151',
                overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',
              }}>
                {f.name}
                {f.name.includes('Load')||f.name.includes('ratio')||f.name==='Particulate Load'
                  ?<span style={{marginLeft:5,fontSize:'0.6rem',background:'#eff6ff',color:'#3b82f6',padding:'1px 5px',borderRadius:8,fontWeight:700}}>eng</span>
                  :null}
              </div>
              {/* Bar */}
              <div style={{position:'relative',height:22,display:'flex',alignItems:'center'}}>
                <div style={{position:'absolute',left:0,right:0,height:10,background:'#f3f4f6',borderRadius:5}}/>
                <div style={{
                  position:'relative',height:10,
                  width:`${Math.max(1,pct)}%`,
                  background:`linear-gradient(90deg,#93c5fd,#3b82f6)`,
                  borderRadius:5,
                  boxShadow: isHov?'0 2px 8px #3b82f640':'none',
                  transition:'box-shadow 0.2s,width 0.7s cubic-bezier(0.4,0,0.2,1)',
                }}/>
              </div>
              {/* Value */}
              <div style={{
                textAlign:'right',fontSize:'0.82rem',fontWeight:700,
                color:'#3b82f6',letterSpacing:'-0.01em',
              }}>
                {f.shap.toFixed(3)}
              </div>
            </div>
          );
        })}
        {hovered!==null&&(
          <div style={{
            marginTop:10,padding:'9px 12px',background:'#f0f9ff',
            border:'1px solid #bae6fd',borderRadius:6,
            fontSize:'0.78rem',color:'#0c4a6e',lineHeight:1.6,
            animation:'fadeIn 0.2s ease',
          }}>
            <strong>{features[hovered].name}</strong>: {features[hovered].desc}
          </div>
        )}
        <div style={{marginTop:12,fontSize:'0.69rem',color:'#9ca3af'}}>
          "eng" = engineered feature derived from raw sensors. Based on SHAP TreeExplainer on stacking ensemble.
        </div>
      </div>
    </div>
  );
}

/* ── 3. Model Metric Radar Chart ── */
function ModelRadarChart() {
  const [hovered, setHovered] = useState(null);
  const metrics = ['Accuracy','F1 Macro','F1 Weighted','ROC-AUC'];
  const models  = [
    {name:'Decision Tree', color:'#94a3b8', vals:[73.47,61.52,71.32,91.42], dash:'6,4'},
    {name:'Random Forest', color:'#3b82f6', vals:[81.33,78.41,81.13,96.91], dash:''},
    {name:'XGBoost',       color:'#f59e0b', vals:[81.49,78.84,81.38,97.08], dash:''},
    {name:'Stacking',      color:'#10b981', vals:[81.71,78.76,81.54,97.00], dash:''},
  ];
  const cx=155,cy=145,maxR=105,n=metrics.length;
  const angle = i => (i/n)*2*Math.PI - Math.PI/2;
  const norm  = v => (v-55)/(100-55);
  const axes  = metrics.map((_,i)=>({
    x:cx+maxR*Math.cos(angle(i)), y:cy+maxR*Math.sin(angle(i)),
    lx:cx+(maxR+24)*Math.cos(angle(i)), ly:cy+(maxR+24)*Math.sin(angle(i)),
  }));
  const poly = vals => vals.map((v,i)=>{
    const f=norm(v);
    return `${cx+maxR*f*Math.cos(angle(i))},${cy+maxR*f*Math.sin(angle(i))}`;
  }).join(' ');

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Model Metric Radar</div>
          <div className="card-subtitle">Accuracy · F1 Macro · F1 Weighted · ROC-AUC — hover a model</div>
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px 18px'}}>
        <svg width="100%" viewBox="0 0 310 300" style={{display:'block',overflow:'visible'}}>
          {[0.25,0.5,0.75,1].map(f=>(
            <polygon key={f}
              points={metrics.map((_,i)=>`${cx+maxR*f*Math.cos(angle(i))},${cy+maxR*f*Math.sin(angle(i))}`).join(' ')}
              fill="none" stroke="#e5e7eb" strokeWidth="1"
            />
          ))}
          {axes.map((a,i)=>(
            <line key={i} x1={cx} y1={cy} x2={a.x} y2={a.y} stroke="#e5e7eb" strokeWidth="1"/>
          ))}
          {models.map((m,mi)=>{
            const isHov=hovered===mi;
            return (
              <polygon key={m.name}
                points={poly(m.vals)}
                fill={m.color} fillOpacity={isHov?0.22:0.07}
                stroke={m.color} strokeWidth={isHov?2.5:1.5}
                strokeDasharray={m.dash}
                style={{transition:'all 0.2s',cursor:'pointer'}}
                onMouseEnter={()=>setHovered(mi)}
                onMouseLeave={()=>setHovered(null)}
              />
            );
          })}
          {hovered!==null&&models[hovered].vals.map((v,i)=>{
            const f=norm(v);
            return <circle key={i}
              cx={cx+maxR*f*Math.cos(angle(i))}
              cy={cy+maxR*f*Math.sin(angle(i))}
              r={4} fill={models[hovered].color}
            />;
          })}
          {axes.map((a,i)=>(
            <text key={i} x={a.lx} y={a.ly}
              textAnchor="middle" dominantBaseline="middle"
              fontSize="10" fontWeight="600" fill="#374151" fontFamily="Inter,sans-serif">
              {metrics[i]}
            </text>
          ))}
          {[0.25,0.5,0.75,1].map(f=>(
            <text key={f} x={cx+3} y={cy-maxR*f+4}
              fontSize="7.5" fill="#9ca3af" fontFamily="Inter,sans-serif">
              {(55+(100-55)*f).toFixed(0)}%
            </text>
          ))}
        </svg>
        <div style={{display:'flex',flexWrap:'wrap',gap:'8px 16px',marginTop:4}}>
          {models.map((m,mi)=>(
            <span key={m.name}
              onMouseEnter={()=>setHovered(mi)}
              onMouseLeave={()=>setHovered(null)}
              style={{
                display:'flex',alignItems:'center',gap:6,
                fontSize:'0.76rem',fontWeight:hovered===mi?700:400,
                color:hovered===mi?m.color:'#6b7280',cursor:'default',transition:'all 0.15s',
              }}>
              <span style={{width:16,height:3,borderRadius:2,background:m.color,display:'inline-block'}}/>
              {m.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 4. Per-class F1 Heatmap ── */
function PerClassHeatmap() {
  const classes = ['Good','Satisfactory','Moderate','Poor','Very Poor','Severe'];
  const models  = ['Decision Tree','Random Forest','XGBoost','Stacking'];
  const data    = {
    'Decision Tree': [0.74,0.77,0.77,0.55,0.50,0.59],
    'Random Forest': [0.84,0.86,0.84,0.70,0.71,0.75],
    'XGBoost':       [0.84,0.87,0.84,0.70,0.72,0.76],
    'Stacking':      [0.85,0.87,0.84,0.70,0.72,0.74],
  };
  const cellTheme = v => {
    if (v>=0.85) return {bg:'#bbf7d0',text:'#065f46'};
    if (v>=0.75) return {bg:'#d1fae5',text:'#047857'};
    if (v>=0.65) return {bg:'#fef3c7',text:'#92400e'};
    if (v>=0.55) return {bg:'#ffedd5',text:'#9a3412'};
    return             {bg:'#fee2e2',text:'#991b1b'};
  };
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Per-Class F1 Score Heatmap</div>
          <div className="card-subtitle">F1 score per risk category per model</div>
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px',overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'separate',borderSpacing:'3px',fontSize:'0.78rem'}}>
          <thead>
            <tr>
              <th style={{textAlign:'left',padding:'4px 6px',fontSize:'0.68rem',color:'#9ca3af',fontWeight:600}}>Model</th>
              {classes.map(c=>(
                <th key={c} style={{textAlign:'center',padding:'4px 4px',fontSize:'0.66rem',color:'#374151',fontWeight:600,whiteSpace:'nowrap'}}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {models.map(m=>(
              <tr key={m}>
                <td style={{padding:'4px 6px',fontWeight:m==='Stacking'?700:400,color:m==='Stacking'?'#1e40af':'#374151',whiteSpace:'nowrap',fontSize:'0.76rem'}}>
                  {m}{m==='Stacking'&&<span className="badge-best" style={{marginLeft:5}}>Best</span>}
                </td>
                {data[m].map((v,i)=>{
                  const {bg,text}=cellTheme(v);
                  return (
                    <td key={i} style={{textAlign:'center',padding:'7px 4px',background:bg,color:text,borderRadius:5,fontWeight:700}}>
                      {(v*100).toFixed(0)}%
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{marginTop:12,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          <span style={{fontSize:'0.68rem',color:'#9ca3af'}}>F1 scale:</span>
          {[
            {bg:'#fee2e2',text:'#991b1b',l:'<55%'},
            {bg:'#ffedd5',text:'#9a3412',l:'55–64%'},
            {bg:'#fef3c7',text:'#92400e',l:'65–74%'},
            {bg:'#d1fae5',text:'#047857',l:'75–84%'},
            {bg:'#bbf7d0',text:'#065f46',l:'≥85%'},
          ].map(({bg,text,l})=>(
            <span key={l} style={{background:bg,color:text,padding:'2px 8px',borderRadius:10,fontSize:'0.68rem',fontWeight:700}}>{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 5. City-wise AQI Distribution (stacked horizontal bars) ── */
function CityAqiChart() {
  const [hovered, setHovered] = useState(null);

  const CATS = [
    {name:'Good',         color:'#10b981'},
    {name:'Satisfactory', color:'#84cc16'},
    {name:'Moderate',     color:'#f59e0b'},
    {name:'Poor',         color:'#f97316'},
    {name:'Very Poor',    color:'#ef4444'},
    {name:'Severe',       color:'#7c3aed'},
  ];
  const cities = [
    {city:'Delhi',      p:[5,10,20,30,25,10]},
    {city:'Patna',      p:[2, 8,18,28,28,16]},
    {city:'Lucknow',    p:[3,10,20,30,25,12]},
    {city:'Gurugram',   p:[3, 8,18,32,27,12]},
    {city:'Kolkata',    p:[5,15,35,25,15, 5]},
    {city:'Ahmedabad',  p:[10,25,35,20, 8, 2]},
    {city:'Hyderabad',  p:[20,35,30,10, 4, 1]},
    {city:'Mumbai',     p:[15,35,30,15, 4, 1]},
    {city:'Chennai',    p:[25,40,25, 8, 2, 0]},
    {city:'Bangalore',  p:[20,40,30, 8, 2, 0]},
  ];

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">City-wise AQI Category Distribution</div>
          <div className="card-subtitle">% of days in each CPCB risk category · CPCB 2015–2020 dataset · Hover for details</div>
        </div>
        <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
          {CATS.map(c=>(
            <span key={c.name} style={{display:'flex',alignItems:'center',gap:4,fontSize:'0.68rem',color:'#6b7280'}}>
              <span style={{width:8,height:8,borderRadius:2,background:c.color,display:'inline-block'}}/>
              {c.name}
            </span>
          ))}
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px'}}>
        {cities.map((row,ri)=>{
          const isHov = hovered===ri;
          const hovSeg = hovered===ri ? hovered : null;
          return (
            <div key={row.city}
              onMouseEnter={()=>setHovered(ri)}
              onMouseLeave={()=>setHovered(null)}
              style={{
                display:'grid',gridTemplateColumns:'90px 1fr',
                gap:'0 12px',alignItems:'center',marginBottom:8,
              }}>
              <div style={{
                fontSize:'0.79rem',fontWeight:isHov?700:400,
                color:isHov?'#111827':'#374151',textAlign:'right',
                transition:'font-weight 0.15s',
              }}>
                {row.city}
              </div>
              <div style={{
                display:'flex',height:22,borderRadius:5,overflow:'hidden',
                boxShadow: isHov?'0 2px 8px rgba(0,0,0,0.12)':'none',
                transition:'box-shadow 0.2s',
              }}>
                {row.p.map((pct,ci)=>(
                  pct>0 && (
                    <div key={ci}
                      title={`${CATS[ci].name}: ${pct}%`}
                      style={{
                        width:`${pct}%`,
                        background:CATS[ci].color,
                        display:'flex',alignItems:'center',justifyContent:'center',
                        fontSize:'0.65rem',fontWeight:700,color:'white',
                        opacity: isHov ? 1 : 0.82,
                        transition:'opacity 0.15s',
                        overflow:'hidden',
                        minWidth: pct>5 ? 'auto' : 0,
                      }}>
                      {pct>8?`${pct}%`:''}
                    </div>
                  )
                ))}
              </div>
            </div>
          );
        })}
        {hovered!==null&&(
          <div style={{
            marginTop:10,padding:'9px 14px',background:'#f8fafc',
            border:'1px solid #e5e7eb',borderRadius:7,animation:'fadeIn 0.2s ease',
          }}>
            <strong style={{fontSize:'0.82rem'}}>{cities[hovered].city}</strong>
            <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:6}}>
              {cities[hovered].p.map((pct,ci)=>(
                pct>0&&<span key={ci} style={{
                  fontSize:'0.76rem',
                  color:CATS[ci].color,fontWeight:700,
                }}>
                  {CATS[ci].name}: {pct}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 6. Pollutant Correlation Matrix ── */
function PollutantCorrelation() {
  const [hovered, setHovered] = useState(null);

  const FEATS = ['PM2.5','PM10','NO','NO2','NOx','CO','SO2','O3'];
  const CORR  = [
  // PM2.5  PM10   NO    NO2   NOx   CO    SO2   O3
    [1.00, 0.85, 0.62, 0.60, 0.68, 0.72, 0.55,-0.15], // PM2.5
    [0.85, 1.00, 0.50, 0.52, 0.58, 0.60, 0.48,-0.10], // PM10
    [0.62, 0.50, 1.00, 0.72, 0.95, 0.55, 0.38,-0.45], // NO
    [0.60, 0.52, 0.72, 1.00, 0.85, 0.58, 0.45,-0.30], // NO2
    [0.68, 0.58, 0.95, 0.85, 1.00, 0.62, 0.42,-0.42], // NOx
    [0.72, 0.60, 0.55, 0.58, 0.62, 1.00, 0.52,-0.20], // CO
    [0.55, 0.48, 0.38, 0.45, 0.42, 0.52, 1.00,-0.10], // SO2
    [-0.15,-0.10,-0.45,-0.30,-0.42,-0.20,-0.10, 1.00], // O3
  ];

  const cellColor = v => {
    if (v === 1.00) return { bg:'#1e40af', text:'white' };
    if (v >= 0.80)  return { bg:'#3b82f6', text:'white' };
    if (v >= 0.60)  return { bg:'#93c5fd', text:'#1e3a8a' };
    if (v >= 0.40)  return { bg:'#bfdbfe', text:'#1e3a8a' };
    if (v >= 0.10)  return { bg:'#eff6ff', text:'#374151' };
    if (v >= -0.10) return { bg:'#f9fafb', text:'#6b7280' };
    if (v >= -0.30) return { bg:'#fee2e2', text:'#991b1b' };
    return                 { bg:'#ef4444', text:'white'   };
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Pollutant Correlation Matrix</div>
          <div className="card-subtitle">Pearson r between sensor readings — blue=positive, red=negative</div>
        </div>
      </div>
      <div className="card-body" style={{padding:'14px 20px',overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'separate',borderSpacing:'2px',fontSize:'0.72rem'}}>
          <thead>
            <tr>
              <th style={{padding:'2px 6px'}}/>
              {FEATS.map(f=>(
                <th key={f} style={{padding:'3px 3px',textAlign:'center',fontSize:'0.65rem',fontWeight:600,color:'#374151'}}>{f}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CORR.map((row,ri)=>(
              <tr key={ri}>
                <td style={{padding:'3px 6px',fontWeight:600,fontSize:'0.68rem',color:'#374151',whiteSpace:'nowrap'}}>
                  {FEATS[ri]}
                </td>
                {row.map((v,ci)=>{
                  const {bg,text}=cellColor(v);
                  const isHov=hovered?.r===ri&&hovered?.c===ci;
                  return (
                    <td key={ci}
                      onMouseEnter={()=>setHovered({r:ri,c:ci,v})}
                      onMouseLeave={()=>setHovered(null)}
                      style={{
                        textAlign:'center',padding:'6px 3px',
                        background:bg,color:text,borderRadius:4,
                        fontWeight:ri===ci?700:400,
                        cursor:'default',
                        transform:isHov?'scale(1.12)':'scale(1)',
                        boxShadow:isHov?'0 2px 8px rgba(0,0,0,0.15)':'none',
                        transition:'all 0.15s',position:'relative',zIndex:isHov?10:1,
                      }}>
                      {v.toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {hovered&&(
          <div style={{
            marginTop:10,padding:'8px 12px',background:'#f8fafc',
            border:'1px solid #e5e7eb',borderRadius:6,
            fontSize:'0.78rem',color:'#374151',animation:'fadeIn 0.15s ease',
          }}>
            <strong>{FEATS[hovered.r]}</strong> vs <strong>{FEATS[hovered.c]}</strong>:{' '}
            r = {hovered.v.toFixed(2)}{' '}
            ({Math.abs(hovered.v)>0.7?'strong':Math.abs(hovered.v)>0.4?'moderate':'weak'}{' '}
            {hovered.v>=0?'positive':'negative'} correlation)
          </div>
        )}
        <div style={{display:'flex',gap:8,marginTop:12,flexWrap:'wrap',alignItems:'center'}}>
          <span style={{fontSize:'0.68rem',color:'#9ca3af'}}>r scale:</span>
          {[
            {bg:'#3b82f6',text:'white',l:'≥0.8'},
            {bg:'#93c5fd',text:'#1e3a8a',l:'0.6–0.8'},
            {bg:'#bfdbfe',text:'#1e3a8a',l:'0.4–0.6'},
            {bg:'#eff6ff',text:'#374151',l:'0.1–0.4'},
            {bg:'#f9fafb',text:'#6b7280',l:'~0'},
            {bg:'#fee2e2',text:'#991b1b',l:'negative'},
          ].map(({bg,text,l})=>(
            <span key={l} style={{background:bg,color:text,padding:'2px 8px',borderRadius:10,fontSize:'0.68rem',fontWeight:700}}>{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 7. Class Distribution Donut (Analysis page) ── */
function ClassDonutChart() {
  const [hovered, setHovered] = useState(null);
  const cats = [
    {name:'Good',         count:1341, color:'#10b981'},
    {name:'Satisfactory', count:8224, color:'#84cc16'},
    {name:'Moderate',     count:8829, color:'#f59e0b'},
    {name:'Poor',         count:2781, color:'#f97316'},
    {name:'Very Poor',    count:2337, color:'#ef4444'},
    {name:'Severe',       count:1338, color:'#7c3aed'},
  ];
  const total = cats.reduce((s,c)=>s+c.count,0);

  function descArc(cx,cy,ro,ri,s,e){
    const r=d=>((d-90)*Math.PI)/180;
    const [sr,er]=[r(s),r(e)];
    const lg=e-s>180?1:0;
    const f=n=>n.toFixed(3);
    return [
      `M ${f(cx+ro*Math.cos(sr))} ${f(cy+ro*Math.sin(sr))}`,
      `A ${ro} ${ro} 0 ${lg} 1 ${f(cx+ro*Math.cos(er))} ${f(cy+ro*Math.sin(er))}`,
      `L ${f(cx+ri*Math.cos(er))} ${f(cy+ri*Math.sin(er))}`,
      `A ${ri} ${ri} 0 ${lg} 0 ${f(cx+ri*Math.cos(sr))} ${f(cy+ri*Math.sin(sr))}`,
      'Z'
    ].join(' ');
  }

  const cx=110,cy=110,ro=90,ri=58;
  let cumDeg=0;
  const segs = cats.map(c=>{
    const deg=(c.count/total)*360;
    const seg={...c,s:cumDeg,e:cumDeg+deg,pct:((c.count/total)*100).toFixed(1)};
    cumDeg+=deg;
    return seg;
  });

  const hovSeg = hovered!==null ? segs[hovered] : null;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Target Class Distribution</div>
          <div className="card-subtitle">24,850 labelled observations from CPCB India</div>
        </div>
      </div>
      <div className="card-body">
        <div style={{display:'flex',gap:24,alignItems:'center'}}>
          <svg width="220" height="220" viewBox="0 0 220 220" style={{flexShrink:0}}>
            <circle cx={cx} cy={cy} r={(ro+ri)/2} fill="none" stroke="#f3f4f6" strokeWidth={ro-ri+2}/>
            {segs.map((seg,i)=>(
              <path key={seg.name}
                d={descArc(cx,cy,hovered===i?ro+6:ro,hovered===i?ri-2:ri,seg.s,seg.e)}
                fill={seg.color}
                opacity={hovered===null||hovered===i?1:0.32}
                stroke="#fff" strokeWidth="2"
                style={{transition:'all 0.2s',cursor:'pointer'}}
                onMouseEnter={()=>setHovered(i)}
                onMouseLeave={()=>setHovered(null)}
              />
            ))}
            <circle cx={cx} cy={cy} r={ri-4} fill="white"/>
            {hovSeg?(
              <>
                <text x={cx} y={cy-14} textAnchor="middle" fontSize="20" fontWeight="800" fill={hovSeg.color} fontFamily="Inter,sans-serif">{hovSeg.pct}%</text>
                <text x={cx} y={cy+4} textAnchor="middle" fontSize="9.5" fill="#374151" fontFamily="Inter,sans-serif">{hovSeg.name}</text>
                <text x={cx} y={cy+20} textAnchor="middle" fontSize="9" fill="#9ca3af" fontFamily="Inter,sans-serif">{hovSeg.count.toLocaleString()} records</text>
              </>
            ):(
              <>
                <text x={cx} y={cy-8} textAnchor="middle" fontSize="18" fontWeight="800" fill="#111827" fontFamily="Inter,sans-serif">24,850</text>
                <text x={cx} y={cy+10} textAnchor="middle" fontSize="9.5" fill="#9ca3af" fontFamily="Inter,sans-serif">total records</text>
              </>
            )}
          </svg>
          <div style={{flex:1,display:'flex',flexDirection:'column',gap:7}}>
            {segs.map((seg,i)=>(
              <div key={seg.name}
                onMouseEnter={()=>setHovered(i)}
                onMouseLeave={()=>setHovered(null)}
                style={{
                  display:'flex',alignItems:'center',gap:8,
                  padding:'5px 8px',borderRadius:7,
                  background:hovered===i?`${seg.color}15`:'transparent',
                  cursor:'default',transition:'background 0.15s',
                }}>
                <span style={{width:10,height:10,borderRadius:2,background:seg.color,flexShrink:0}}/>
                <span style={{width:80,fontSize:'0.79rem',fontWeight:hovered===i?700:400,color:hovered===i?'#111827':'#374151'}}>{seg.name}</span>
                <div style={{flex:1,height:6,background:'#f3f4f6',borderRadius:3,overflow:'hidden'}}>
                  <div style={{width:`${(seg.count/8829)*100}%`,height:'100%',background:seg.color,borderRadius:3}}/>
                </div>
                <span style={{width:36,textAlign:'right',fontSize:'0.72rem',fontWeight:700,color:seg.color}}>{seg.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
