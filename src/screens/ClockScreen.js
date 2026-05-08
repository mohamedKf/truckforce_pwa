import { useState, useEffect, useRef } from 'react';
import { useApp } from '../utils/AppContext';
import { t } from '../utils/i18n';
import api from '../services/api';

const pad = n => String(n).padStart(2,'0');
const fmtTime = dt => dt ? new Date(dt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '—';
const fmtHours = h => { if(!h&&h!==0)return'—'; const hrs=Math.floor(h),mins=Math.round((h-hrs)*60); return `${hrs}:${pad(mins)}`; };
const getToday = () => new Date().toISOString().slice(0,10);

export default function ClockScreen() {
  const { lang, driver } = useApp();
  const [att, setAtt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [time, setTime] = useState(new Date());
  const timerRef = useRef(null);
  const clockRef = useRef(null);

  const load = async () => {
    setLoading(true);
    const today = getToday();
    const res = await api.getAttendance(today, today);
    if (res.ok && res.data.length > 0) setAtt(res.data[0]);
    else setAtt(null);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { clockRef.current = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(clockRef.current); }, []);
  useEffect(() => {
    if (att?.clock_in && !att?.clock_out) {
      const start = new Date(att.clock_in).getTime();
      timerRef.current = setInterval(() => setElapsed((Date.now()-start)/1000), 1000);
    } else { clearInterval(timerRef.current); setElapsed(0); }
    return () => clearInterval(timerRef.current);
  }, [att]);

  const getPos = () => new Promise(res => {
    if (!navigator.geolocation) return res({lat:null,lng:null});
    navigator.geolocation.getCurrentPosition(
      p => res({lat:p.coords.latitude,lng:p.coords.longitude}),
      () => res({lat:null,lng:null}),
      {enableHighAccuracy:true,timeout:15000}
    );
  });

  const handleClock = async () => {
    setActing(true); setError('');
    const {lat,lng} = await getPos();
    const isClockedIn = att?.clock_in && !att?.clock_out;
    const res = isClockedIn ? await api.clockOut(lat,lng) : await api.clockIn(lat,lng);
    if (res.ok) await load();
    else setError(res.data?.error||'Error');
    setActing(false);
  };

  const isClockedIn = att?.clock_in && !att?.clock_out;
  const isCompleted = att?.clock_in && att?.clock_out;
  const eH = Math.floor(elapsed/3600), eM = Math.floor((elapsed%3600)/60), eS = Math.floor(elapsed%60);
  const initials = (driver?.full_name||'D').trim().split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

  return (
    <div className="cs-root">
      {/* Greeting */}
      <div className="cs-greeting">
        <div className="cs-avatar">{initials}</div>
        <div>
          <p className="cs-hello">שלום, {driver?.full_name?.split(' ')[0] || 'נהג'}</p>
          <p className="cs-date">{time.toLocaleDateString([], {weekday:'long',day:'numeric',month:'long'})}</p>
        </div>
      </div>

      {/* Main clock card */}
      <div className={`cs-card ${isClockedIn?'active':isCompleted?'done':''}`}>
        {/* Ambient ring */}
        <div className="cs-ring" />

        {/* Live clock */}
        <div className="cs-live-time">{pad(time.getHours())}:{pad(time.getMinutes())}<span className="cs-live-sec">:{pad(time.getSeconds())}</span></div>

        {/* Status */}
        <div className="cs-status-row">
          <span className={`cs-dot ${isClockedIn?'green':isCompleted?'amber':'red'}`} />
          <span className="cs-status-text">
            {loading ? t('loading',lang) : isCompleted ? t('shift_done',lang) : isClockedIn ? t('clocked_in',lang) : t('not_clocked',lang)}
          </span>
        </div>

        {/* Elapsed when active */}
        {isClockedIn && (
          <div className="cs-elapsed">
            <span>{pad(eH)}</span><span className="cs-colon">:</span>
            <span>{pad(eM)}</span><span className="cs-colon">:</span>
            <span>{pad(eS)}</span>
          </div>
        )}

        {/* Times grid */}
        <div className="cs-times">
          <div className="cs-time-col">
            <span className="cs-time-label">כניסה</span>
            <span className="cs-time-val cs-in">{fmtTime(att?.clock_in)}</span>
          </div>
          {isCompleted && <>
            <div className="cs-times-sep" />
            <div className="cs-time-col">
              <span className="cs-time-label">יציאה</span>
              <span className="cs-time-val cs-out">{fmtTime(att?.clock_out)}</span>
            </div>
            <div className="cs-times-sep" />
            <div className="cs-time-col">
              <span className="cs-time-label">שעות</span>
              <span className="cs-time-val cs-hrs">{fmtHours(att?.total_hours)}</span>
            </div>
          </>}
        </div>
      </div>

      {/* Action button */}
      {!isCompleted && (
        <button className={`cs-btn ${isClockedIn?'cs-out-btn':'cs-in-btn'}`} onClick={handleClock} disabled={acting||loading}>
          {acting ? <span className="spinner" style={{borderTopColor:isClockedIn?'var(--red)':'#000'}} />
            : isClockedIn ? `■  ${t('clock_out',lang)}` : `▶  ${t('clock_in',lang)}`}
        </button>
      )}

      {error && <div className="cs-error">{error}</div>}

      <style>{`
        .cs-root { padding:20px; display:flex; flex-direction:column; gap:14px; animation:fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both; }
        .cs-greeting { display:flex; align-items:center; gap:12px; padding:4px 0; }
        .cs-avatar { width:44px; height:44px; border-radius:50%; background:var(--amber); color:#000; font-family:var(--font-display); font-weight:800; font-size:16px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .cs-hello { font-size:16px; font-weight:600; color:var(--text-1); }
        .cs-date { font-size:12px; color:var(--text-3); margin-top:2px; }
        .cs-card { position:relative; background:var(--surface); border:1px solid var(--border); border-radius:var(--r-xl); padding:28px 24px; display:flex; flex-direction:column; align-items:center; gap:16px; overflow:hidden; transition:all 0.4s; }
        .cs-card.active { border-color:rgba(34,197,94,0.25); }
        .cs-card.done  { border-color:rgba(245,166,35,0.2); }
        .cs-ring { position:absolute; top:-60px; right:-60px; width:180px; height:180px; border-radius:50%; background:var(--amber-dim); filter:blur(40px); pointer-events:none; transition:all 0.4s; }
        .cs-card.active .cs-ring { background:rgba(34,197,94,0.08); }
        .cs-live-time { font-family:var(--font-display); font-size:52px; font-weight:800; letter-spacing:-0.03em; color:var(--text-1); line-height:1; }
        .cs-live-sec { font-size:28px; color:var(--text-3); }
        .cs-status-row { display:flex; align-items:center; gap:8px; }
        .cs-dot { width:8px; height:8px; border-radius:50%; }
        .cs-dot.green { background:var(--green); box-shadow:0 0 8px var(--green); animation:pulse 2s ease infinite; }
        .cs-dot.amber { background:var(--amber); }
        .cs-dot.red   { background:var(--red); }
        .cs-status-text { font-size:13px; color:var(--text-2); font-weight:500; }
        .cs-elapsed { font-family:var(--font-display); font-size:36px; font-weight:700; letter-spacing:-0.02em; display:flex; align-items:center; gap:1px; color:var(--green); }
        .cs-colon { color:rgba(34,197,94,0.5); animation:pulse 1s ease infinite; }
        .cs-times { display:flex; align-items:center; gap:16px; width:100%; padding-top:16px; border-top:1px solid var(--border); }
        .cs-time-col { flex:1; display:flex; flex-direction:column; align-items:center; gap:4px; }
        .cs-times-sep { width:1px; height:36px; background:var(--border); }
        .cs-time-label { font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--text-3); font-weight:700; }
        .cs-time-val { font-family:var(--font-display); font-size:22px; font-weight:700; }
        .cs-in  { color:var(--green); }
        .cs-out { color:var(--red); }
        .cs-hrs { color:var(--amber); }
        .cs-btn { width:100%; height:60px; border:none; border-radius:var(--r-lg); font-family:var(--font-display); font-size:17px; font-weight:700; cursor:pointer; letter-spacing:0.03em; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:10px; -webkit-tap-highlight-color:transparent; }
        .cs-in-btn { background:var(--amber); color:#000; animation:breathe 3s ease infinite; }
        .cs-out-btn { background:var(--red-dim); color:var(--red); border:1px solid rgba(239,68,68,0.2); }
        .cs-btn:disabled { opacity:0.5; animation:none; }
        .cs-error { background:var(--red-dim); border:1px solid rgba(239,68,68,0.2); color:var(--red); padding:12px 16px; border-radius:var(--r-md); font-size:13px; }
      `}</style>
    </div>
  );
}
