import { useState, useEffect, useRef } from 'react';
import { useApp } from '../utils/AppContext';
import { t } from '../utils/i18n';
import api from '../services/api';

const pad = n => String(n).padStart(2,'0');

export default function CraneScreen() {
  const { lang } = useApp();
  const [sessions, setSessions] = useState([]);
  const [active, setActive]     = useState(null);
  const [loading, setLoading]   = useState(true);
  const [acting, setActing]     = useState(false);
  const [elapsed, setElapsed]   = useState(0);
  const [notes, setNotes]       = useState('');
  const timerRef = useRef(null);

  const load = async () => {
    setLoading(true);
    const res = await api.getCraneSessions();
    if (res.ok) {
      setSessions(res.data);
      setActive(res.data.find(s => !s.work_end) || null);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (active?.work_start) {
      const s = new Date(active.work_start).getTime();
      timerRef.current = setInterval(() => setElapsed((Date.now()-s)/1000), 1000);
    } else { clearInterval(timerRef.current); setElapsed(0); }
    return () => clearInterval(timerRef.current);
  }, [active]);

  const handleStart = async () => { setActing(true); await api.startCrane(null,null,notes); await load(); setNotes(''); setActing(false); };
  const handleStop  = async () => { if (!active) return; setActing(true); await api.endCrane(active.id,notes); await load(); setNotes(''); setActing(false); };

  const today = new Date().toISOString().slice(0,10);
  const todaySessions = sessions.filter(s => s.date===today && s.work_end);
  const todayHours = todaySessions.reduce((s,x) => s+(x.total_hours||0), 0);
  const eH=Math.floor(elapsed/3600), eM=Math.floor((elapsed%3600)/60), eS=Math.floor(elapsed%60);

  return (
    <div className="cr-root">
      {/* Main panel */}
      <div className={`cr-panel card ${active?'cr-active':''}`}>
        {/* Background decoration */}
        <div className="cr-panel-bg" />

        {/* Header */}
        <div className="cr-panel-header">
          <div className="cr-panel-icon">🏗</div>
          <div className={`badge ${active?'badge-green':'badge-muted'}`}>
            {active ? t('crane_running',lang) : t('crane_start',lang)}
          </div>
        </div>

        {/* Timer display */}
        <div className="cr-timer-wrap">
          {active ? (
            <div className="cr-timer">
              <div className="cr-timer-block"><span className="cr-timer-num">{pad(eH)}</span><span className="cr-timer-unit">h</span></div>
              <span className="cr-timer-sep">:</span>
              <div className="cr-timer-block"><span className="cr-timer-num">{pad(eM)}</span><span className="cr-timer-unit">m</span></div>
              <span className="cr-timer-sep">:</span>
              <div className="cr-timer-block"><span className="cr-timer-num">{pad(eS)}</span><span className="cr-timer-unit">s</span></div>
            </div>
          ) : (
            <div className="cr-idle">
              <p className="cr-idle-num">{todayHours.toFixed(1)}</p>
              <p className="cr-idle-label">שעות היום</p>
            </div>
          )}
        </div>

        {/* Notes */}
        <textarea className="input cr-notes" placeholder="הערות..." value={notes} onChange={e=>setNotes(e.target.value)} rows={2} />

        {/* Action */}
        <button
          className={`btn btn-full cr-action ${active?'btn-danger':'btn-primary'}`}
          onClick={active?handleStop:handleStart}
          disabled={acting||loading}
        >
          {acting ? <span className="spinner" style={{borderTopColor:active?'var(--red)':'#000'}} />
            : active ? `■  ${t('crane_stop',lang)}` : `▶  ${t('crane_start',lang)}`}
        </button>
      </div>

      {/* Today sessions */}
      {todaySessions.length > 0 && (
        <div className="cr-sessions">
          <p className="cr-sessions-title">היום — {todaySessions.length} סשנים · {todayHours.toFixed(1)}h</p>
          {todaySessions.map(s => (
            <div key={s.id} className="cr-session card">
              <div className="cr-sess-row">
                <div className="cr-sess-times">
                  <span className="cr-sess-in">{new Date(s.work_start).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span>
                  <span className="cr-sess-arrow"> → </span>
                  <span className="cr-sess-out">{new Date(s.work_end).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span>
                </div>
                <span className="badge badge-amber">{(s.total_hours||0).toFixed(1)}h</span>
              </div>
              {s.notes && <p className="cr-sess-note">{s.notes}</p>}
            </div>
          ))}
        </div>
      )}

      <style>{`
        .cr-root { padding:16px; display:flex; flex-direction:column; gap:12px; animation:fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both; }
        .cr-panel { position:relative; padding:24px; display:flex; flex-direction:column; gap:18px; overflow:hidden; transition:all 0.4s; }
        .cr-panel.cr-active { border-color:rgba(34,197,94,0.3); }
        .cr-panel-bg { position:absolute; bottom:-40px; right:-40px; width:160px; height:160px; border-radius:50%; background:var(--amber-dim); filter:blur(50px); pointer-events:none; transition:all 0.4s; }
        .cr-panel.cr-active .cr-panel-bg { background:rgba(34,197,94,0.08); }
        .cr-panel-header { display:flex; align-items:center; gap:12px; }
        .cr-panel-icon { font-size:32px; line-height:1; }
        .cr-timer-wrap { display:flex; justify-content:center; padding:8px 0; }
        .cr-timer { display:flex; align-items:center; gap:4px; }
        .cr-timer-block { display:flex; flex-direction:column; align-items:center; gap:2px; }
        .cr-timer-num { font-family:var(--font-display); font-size:44px; font-weight:800; color:var(--green); letter-spacing:-0.02em; line-height:1; }
        .cr-timer-unit { font-size:10px; color:var(--green); text-transform:uppercase; letter-spacing:0.1em; opacity:0.7; }
        .cr-timer-sep { font-family:var(--font-display); font-size:36px; font-weight:800; color:rgba(34,197,94,0.4); animation:pulse 1s ease infinite; line-height:1; padding-bottom:12px; }
        .cr-idle { text-align:center; }
        .cr-idle-num { font-family:var(--font-display); font-size:56px; font-weight:800; color:var(--amber); letter-spacing:-0.03em; }
        .cr-idle-label { font-size:12px; color:var(--text-3); text-transform:uppercase; letter-spacing:0.1em; margin-top:4px; }
        .cr-notes { resize:none; font-size:14px; }
        .cr-action { height:54px; font-family:var(--font-display); font-size:16px; font-weight:700; letter-spacing:0.03em; }
        .cr-sessions { display:flex; flex-direction:column; gap:8px; }
        .cr-sessions-title { font-size:12px; color:var(--text-3); text-transform:uppercase; letter-spacing:0.08em; font-weight:700; padding:0 4px; }
        .cr-session { padding:13px 16px; display:flex; flex-direction:column; gap:6px; }
        .cr-sess-row { display:flex; justify-content:space-between; align-items:center; }
        .cr-sess-times { font-size:15px; font-weight:600; }
        .cr-sess-in  { color:var(--green); }
        .cr-sess-arrow { color:var(--text-3); }
        .cr-sess-out { color:var(--red); }
        .cr-sess-note { font-size:12px; color:var(--text-3); font-style:italic; }
      `}</style>
    </div>
  );
}
