import { useState, useEffect } from 'react';
import { useApp } from '../utils/AppContext';
import { t } from '../utils/i18n';
import api from '../services/api';

const getToday = () => new Date().toISOString().slice(0,10);
const fmtDate  = d => new Date(d+'T00:00:00').toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'});

export default function RoutesScreen() {
  const { lang } = useApp();
  const [date, setDate] = useState(getToday());
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);
  const [expanded, setExpanded] = useState(null);

  const load = async (d) => {
    setLoading(true);
    const res = await api.getScheduleByDate(d);
    setSchedule(res.ok ? res.data : null);
    setLoading(false);
  };

  useEffect(() => { load(date); }, [date]);

  const shift = (n) => {
    const d = new Date(date); d.setDate(d.getDate()+n);
    setDate(d.toISOString().slice(0,10)); setExpanded(null);
  };

  const act = async (stop, status) => {
    setActing(stop.id);
    await api.updateStop(stop.id, status);
    await load(date);
    setActing(null);
  };

  const stops = schedule?.stops || [];
  const done  = stops.filter(s => s.status === 'done').length;
  const total = stops.length;
  const pct   = total ? Math.round((done/total)*100) : 0;

  const STATUS_ICON = { done:'✓', skipped:'✗', pending:'○' };
  const STATUS_CLS  = { done:'stop-done', skipped:'stop-skip', pending:'' };

  return (
    <div className="rs-root">
      {/* Date bar */}
      <div className="rs-datebar">
        <button className="rs-arrow" onClick={() => shift(-1)}>‹</button>
        <div className="rs-date-center">
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="rs-date-input" />
          <span className="rs-date-label">{fmtDate(date)}</span>
        </div>
        <button className="rs-arrow" onClick={() => shift(1)}>›</button>
      </div>

      {loading ? (
        <div className="rs-loader"><span className="spinner" /></div>
      ) : !schedule ? (
        <div className="rs-empty">
          <div className="rs-empty-icon">🗺</div>
          <p className="rs-empty-title">{t('no_route',lang)}</p>
          <p className="rs-empty-sub">אין עצירות מתוכננות</p>
        </div>
      ) : (
        <>
          {/* Progress card */}
          <div className="rs-progress card">
            <div className="rsp-top">
              <div>
                <p className="rsp-label">{t('stops',lang)}</p>
                <p className="rsp-count"><span className="rsp-done">{done}</span>/{total}</p>
              </div>
              <div className="rsp-circle">
                <svg width="56" height="56" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="22" fill="none" stroke="var(--border-2)" strokeWidth="4"/>
                  <circle cx="28" cy="28" r="22" fill="none" stroke="var(--amber)" strokeWidth="4"
                    strokeDasharray={`${2*Math.PI*22}`}
                    strokeDashoffset={`${2*Math.PI*22*(1-pct/100)}`}
                    strokeLinecap="round" transform="rotate(-90 28 28)" style={{transition:'stroke-dashoffset 0.5s ease'}}/>
                  <text x="28" y="33" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--amber)" fontFamily="Syne">{pct}%</text>
                </svg>
              </div>
            </div>
            <div className="rsp-bar">
              <div className="rsp-fill" style={{width:`${pct}%`}} />
            </div>
            {schedule.manager_notes && <p className="rsp-notes">📝 {schedule.manager_notes}</p>}
          </div>

          {/* Stops */}
          <div className="rs-stops">
            {stops.map((stop, i) => {
              const isExp = expanded === stop.id;
              return (
                <div key={stop.id} className={`rs-stop card ${STATUS_CLS[stop.status]}`} style={{animationDelay:`${i*0.05}s`}}>
                  <div className="rss-header" onClick={() => setExpanded(isExp ? null : stop.id)}>
                    <div className="rss-num">
                      <span className={`rss-badge ${stop.status==='done'?'green':stop.status==='skipped'?'red':'amber'}`}>
                        {STATUS_ICON[stop.status]}{stop.order}
                      </span>
                    </div>
                    <div className="rss-info">
                      <p className="rss-name">{stop.site_name}</p>
                      <p className="rss-addr">{stop.address}</p>
                      {stop.expected_arrival && <p className="rss-time">🕐 {stop.expected_arrival}</p>}
                    </div>
                    <span className="rss-chevron" style={{transform:isExp?'rotate(180deg)':'none'}}>⌄</span>
                  </div>

                  {isExp && (
                    <div className="rss-body slide-up">
                      {stop.notes && <p className="rss-note">{stop.notes}</p>}
                      {stop.status === 'pending' && (
                        <div className="rss-actions">
                          {stop.latitude && (
                            <a className="btn btn-secondary rss-nav-btn"
                              href={`https://waze.com/ul?ll=${stop.latitude},${stop.longitude}&navigate=yes`}
                              target="_blank" rel="noreferrer">
                              🧭 {t('navigate',lang)}
                            </a>
                          )}
                          <button className="btn btn-primary rss-done-btn"
                            onClick={() => act(stop,'done')} disabled={acting===stop.id}>
                            {acting===stop.id ? <span className="spinner" style={{borderTopColor:'#000'}} /> : t('mark_done',lang)}
                          </button>
                          <button className="btn btn-danger rss-skip-btn"
                            onClick={() => act(stop,'skipped')} disabled={acting===stop.id}>
                            {t('skip_stop',lang)}
                          </button>
                        </div>
                      )}
                      {stop.status !== 'pending' && (
                        <button className="btn btn-secondary btn-full" style={{marginTop:8}}
                          onClick={() => act(stop,'pending')} disabled={acting===stop.id}>
                          ↺ בטל
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <style>{`
        .rs-root { padding:16px; display:flex; flex-direction:column; gap:12px; animation:fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both; }
        .rs-datebar { display:flex; align-items:center; gap:8px; background:var(--surface); border:1px solid var(--border); border-radius:var(--r-lg); padding:12px 14px; }
        .rs-arrow { background:none; border:none; color:var(--text-2); font-size:26px; cursor:pointer; padding:0 6px; line-height:1; transition:color 0.15s; }
        .rs-arrow:hover { color:var(--amber); }
        .rs-date-center { flex:1; display:flex; flex-direction:column; align-items:center; gap:1px; }
        .rs-date-input { background:none; border:none; color:var(--amber); font-family:var(--font-display); font-size:14px; font-weight:700; text-align:center; cursor:pointer; width:130px; }
        .rs-date-label { font-size:11px; color:var(--text-3); }
        .rs-loader { display:flex; justify-content:center; padding:48px; }
        .rs-empty { display:flex; flex-direction:column; align-items:center; padding:56px 24px; gap:10px; text-align:center; }
        .rs-empty-icon { font-size:52px; opacity:0.3; }
        .rs-empty-title { font-size:17px; font-weight:600; color:var(--text-2); }
        .rs-empty-sub { font-size:13px; color:var(--text-3); }
        .rs-progress { padding:18px; }
        .rsp-top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px; }
        .rsp-label { font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--text-3); font-weight:700; margin-bottom:4px; }
        .rsp-count { font-family:var(--font-display); font-size:32px; font-weight:800; color:var(--text-1); }
        .rsp-done { color:var(--amber); }
        .rsp-bar { height:4px; background:var(--surface-3); border-radius:2px; overflow:hidden; }
        .rsp-fill { height:100%; background:linear-gradient(90deg,var(--amber),#FFD700); border-radius:2px; transition:width 0.6s cubic-bezier(0.34,1.56,0.64,1); }
        .rsp-notes { font-size:12px; color:var(--text-3); margin-top:12px; font-style:italic; }
        .rs-stops { display:flex; flex-direction:column; gap:8px; }
        .rs-stop { overflow:hidden; animation:fadeUp 0.4s cubic-bezier(0.16,1,0.3,1) both; transition:border-color 0.2s; }
        .rs-stop.stop-done  { opacity:0.65; }
        .rs-stop.stop-skip  { opacity:0.5; }
        .rss-header { display:flex; align-items:flex-start; gap:12px; padding:14px 16px; cursor:pointer; }
        .rss-badge { display:inline-flex; align-items:center; width:32px; height:32px; border-radius:50%; justify-content:center; font-size:12px; font-weight:800; flex-shrink:0; }
        .rss-badge.green  { background:var(--green-dim);  color:var(--green); }
        .rss-badge.red    { background:var(--red-dim);    color:var(--red); }
        .rss-badge.amber  { background:var(--amber-dim);  color:var(--amber); }
        .rss-info { flex:1; min-width:0; }
        .rss-name { font-weight:700; font-size:15px; color:var(--text-1); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .rss-addr { font-size:12px; color:var(--text-3); margin-top:2px; }
        .rss-time { font-size:11px; color:var(--text-3); margin-top:3px; }
        .rss-chevron { color:var(--text-3); font-size:18px; transition:transform 0.2s; flex-shrink:0; margin-top:2px; }
        .rss-body { padding:0 16px 14px; display:flex; flex-direction:column; gap:8px; border-top:1px solid var(--border); padding-top:12px; margin-top:-2px; }
        .rss-note { font-size:13px; color:var(--text-2); font-style:italic; }
        .rss-actions { display:flex; gap:7px; flex-wrap:wrap; }
        .rss-nav-btn  { flex:1; font-size:13px; padding:9px 10px; height:auto; text-decoration:none; text-align:center; }
        .rss-done-btn { flex:2; font-size:13px; padding:9px 10px; height:auto; }
        .rss-skip-btn { flex:1; font-size:13px; padding:9px 10px; height:auto; }
      `}</style>
    </div>
  );
}
