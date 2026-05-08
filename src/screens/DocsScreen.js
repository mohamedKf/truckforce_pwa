import { useState, useEffect } from 'react';
import { useApp } from '../utils/AppContext';
import { t } from '../utils/i18n';
import api from '../services/api';

const pad = n => String(n).padStart(2,'0');
const fmtM = (h) => { if(!h&&h!==0)return'—'; const hrs=Math.floor(h),mins=Math.round((h-hrs)*60); return `${hrs}:${pad(mins)}`; };
const fmtMoney = n => n!=null ? `₪${Number(n).toLocaleString('he-IL')}` : '—';
const MONTHS = {he:['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],ar:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],ru:['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек']};
const S_CLR = {pending:'badge-amber',approved:'badge-green',paid:'badge-green',rejected:'badge-red'};

const TABS = [
  {id:'pay', icon:'💰', key:'payrolls'},
  {id:'doc', icon:'📄', key:'nav_docs'},
  {id:'fix', icon:'✏', key:'request_fix'},
];

export default function DocsScreen() {
  const { lang } = useApp();
  const [tab, setTab] = useState('pay');
  const [payrolls, setPayrolls] = useState([]);
  const [docs, setDocs] = useState([]);
  const [fixes, setFixes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [pr, ps, dc, fx] = await Promise.all([api.getPayrolls(), api.getPayslips(), api.getDocuments(), api.getFixRequests()]);
      const all = [
        ...(pr.ok ? pr.data.map(p=>({...p,_t:'payroll'})) : []),
        ...(ps.ok ? ps.data.map(p=>({...p,_t:'payslip'})) : []),
      ].sort((a,b) => (b.year*100+b.month)-(a.year*100+a.month));
      setPayrolls(all);
      setDocs(dc.ok?dc.data:[]);
      setFixes(fx.ok?fx.data:[]);
      setLoading(false);
    })();
  }, []);

  const pendingFixes = fixes.filter(f=>f.status==='pending').length;
  const MN = MONTHS[lang] || MONTHS.he;

  return (
    <div className="ds-root">
      {/* Tab bar */}
      <div className="ds-tabs">
        {TABS.map(tb => (
          <button key={tb.id} className={`ds-tab ${tab===tb.id?'active':''}`} onClick={() => setTab(tb.id)}>
            <span className="ds-tab-icon">{tb.icon}</span>
            <span className="ds-tab-label">{t(tb.key,lang)}</span>
            {tb.id==='fix' && pendingFixes>0 && <span className="ds-tab-badge">{pendingFixes}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{display:'flex',justifyContent:'center',padding:'48px'}}><span className="spinner"/></div>
      ) : (
        <div className="ds-content">
          {/* Payrolls */}
          {tab==='pay' && (payrolls.length===0 ? (
            <div className="ds-empty"><div className="ds-empty-icon">💰</div><p>{t('no_payrolls',lang)}</p></div>
          ) : payrolls.map(p => (
            <div key={`${p._t}-${p.id}`} className="ds-payroll card">
              <div className="dsp-top">
                <div className="dsp-period">
                  <span className="dsp-month">{MN[p.month-1]}</span>
                  <span className="dsp-year">{p.year}</span>
                </div>
                <div className="dsp-net">
                  <span className="dsp-net-val">{fmtMoney(p.net_pay)}</span>
                  <span className={`badge ${S_CLR[p.status]||'badge-muted'}`}>{p.status}</span>
                </div>
              </div>
              <div className="dsp-divider" />
              <div className="dsp-details">
                <div className="dsp-stat"><span className="dsp-stat-label">ברוטו</span><span className="dsp-stat-val">{fmtMoney(p.gross_pay)}</span></div>
                {p.regular_hours!=null && <div className="dsp-stat"><span className="dsp-stat-label">שעות</span><span className="dsp-stat-val">{fmtM(p.regular_hours)}</span></div>}
                {p.working_days>0 && <div className="dsp-stat"><span className="dsp-stat-label">ימים</span><span className="dsp-stat-val">{p.working_days}</span></div>}
                {p.income_tax>0 && <div className="dsp-stat"><span className="dsp-stat-label">מס</span><span className="dsp-stat-val red">-{fmtMoney(p.income_tax)}</span></div>}
              </div>
            </div>
          )))}

          {/* Docs */}
          {tab==='doc' && (docs.length===0 ? (
            <div className="ds-empty"><div className="ds-empty-icon">📁</div><p>אין מסמכים</p></div>
          ) : docs.map(d => (
            <div key={d.id} className="ds-doc card" onClick={() => d.file && window.open(d.file,'_blank')}>
              <div className="dsd-icon">📄</div>
              <div className="dsd-info">
                <p className="dsd-title">{d.title}</p>
                <p className="dsd-meta">{d.doc_type} · {d.uploaded_at?.slice(0,10)}</p>
              </div>
              <span className="dsd-arrow">→</span>
            </div>
          )))}

          {/* Fix requests */}
          {tab==='fix' && (fixes.length===0 ? (
            <div className="ds-empty"><div className="ds-empty-icon">✏</div><p>אין בקשות תיקון</p></div>
          ) : fixes.map(f => (
            <div key={f.id} className="ds-fix card">
              <div className="dsf-header">
                <span className="dsf-date">{f.date}</span>
                <span className={`badge ${S_CLR[f.status]||'badge-muted'}`}>{f.status}</span>
              </div>
              <p className="dsf-reason">{f.reason}</p>
              {f.manager_note && <p className="dsf-note">מנהל: {f.manager_note}</p>}
            </div>
          )))}
        </div>
      )}

      <style>{`
        .ds-root { padding:16px; display:flex; flex-direction:column; gap:12px; animation:fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both; }
        .ds-tabs { display:flex; background:var(--surface); border:1px solid var(--border); border-radius:var(--r-lg); padding:5px; gap:4px; }
        .ds-tab { flex:1; display:flex; flex-direction:column; align-items:center; gap:3px; padding:10px 6px; border:none; background:none; cursor:pointer; border-radius:var(--r-md); font-family:var(--font-body); transition:all 0.2s; color:var(--text-3); position:relative; }
        .ds-tab.active { background:var(--amber-dim); color:var(--amber); }
        .ds-tab-icon { font-size:18px; }
        .ds-tab-label { font-size:10px; font-weight:600; text-transform:uppercase; letter-spacing:0.06em; }
        .ds-tab-badge { position:absolute; top:4px; right:6px; background:var(--red); color:#fff; border-radius:10px; font-size:9px; padding:1px 5px; font-weight:700; }
        .ds-content { display:flex; flex-direction:column; gap:8px; }
        .ds-empty { display:flex; flex-direction:column; align-items:center; padding:56px 24px; gap:10px; }
        .ds-empty-icon { font-size:48px; opacity:0.25; }
        .ds-empty p { color:var(--text-3); font-size:14px; }
        .ds-payroll { padding:18px; }
        .dsp-top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px; }
        .dsp-period { display:flex; flex-direction:column; gap:1px; }
        .dsp-month { font-family:var(--font-display); font-size:22px; font-weight:800; color:var(--text-1); }
        .dsp-year { font-size:12px; color:var(--text-3); }
        .dsp-net { display:flex; flex-direction:column; align-items:flex-end; gap:5px; }
        .dsp-net-val { font-family:var(--font-display); font-size:26px; font-weight:800; color:var(--green); }
        .dsp-divider { height:1px; background:var(--border); margin:0 0 12px; }
        .dsp-details { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
        .dsp-stat { display:flex; flex-direction:column; gap:2px; }
        .dsp-stat-label { font-size:10px; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-3); font-weight:700; }
        .dsp-stat-val { font-size:15px; font-weight:700; color:var(--text-1); }
        .dsp-stat-val.red { color:var(--red); }
        .ds-doc { padding:14px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; transition:border-color 0.15s; }
        .ds-doc:hover { border-color:var(--amber); }
        .dsd-icon { font-size:26px; }
        .dsd-info { flex:1; }
        .dsd-title { font-weight:600; font-size:14px; margin-bottom:2px; }
        .dsd-meta { font-size:11px; color:var(--text-3); text-transform:capitalize; }
        .dsd-arrow { color:var(--amber); font-size:18px; }
        .ds-fix { padding:14px 16px; display:flex; flex-direction:column; gap:7px; }
        .dsf-header { display:flex; justify-content:space-between; align-items:center; }
        .dsf-date { font-weight:700; font-size:14px; }
        .dsf-reason { font-size:13px; color:var(--text-2); }
        .dsf-note { font-size:12px; color:var(--text-3); font-style:italic; padding-top:6px; border-top:1px solid var(--border); }
      `}</style>
    </div>
  );
}
