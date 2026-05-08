import { useState, useEffect } from 'react';
import { useApp } from '../utils/AppContext';
import { t } from '../utils/i18n';
import api from '../services/api';

const pad = (n) => String(n).padStart(2, '0');
const fmtTime  = (dt) => dt ? new Date(dt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '—';
const fmtHours = (h) => {
  if (!h && h !== 0) return null;
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}:${pad(mins)}`;
};

const DAY_LABELS = {
  he: ['א','ב','ג','ד','ה','ו','ש'],
  ar: ['ح','ن','ث','ر','خ','ج','س'],
  ru: ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],
};

const MONTH_NAMES = {
  he: ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],
  ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
  ru: ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
};

export default function CalendarScreen() {
  const { lang } = useApp();
  const [year, setYear]   = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [showFix, setShowFix]   = useState(false);
  const [fixIn, setFixIn]       = useState('');
  const [fixOut, setFixOut]     = useState('');
  const [fixReason, setFixReason] = useState('');
  const [fixing, setFixing]     = useState(false);
  const [fixDone, setFixDone]   = useState(false);

  const load = async () => {
    setLoading(true);
    const from = `${year}-${pad(month)}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${pad(month)}-${pad(lastDay)}`;
    const res = await api.getAttendance(from, to);
    if (res.ok) setRecords(res.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [year, month]);

  const changeMonth = (delta) => {
    setSelected(null); setShowFix(false);
    let m = month + delta, y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1)  { m = 12; y--; }
    setMonth(m); setYear(y);
  };

  const attMap = {};
  records.forEach(r => { attMap[r.date] = r; });

  const firstDay    = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const today       = new Date().toISOString().slice(0, 10);
  const totalCells  = Math.ceil((daysInMonth + firstDay) / 7) * 7;

  const cells = Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - firstDay + 1;
    if (dayNum < 1 || dayNum > daysInMonth) return null;
    const dateStr  = `${year}-${pad(month)}-${pad(dayNum)}`;
    const rec      = attMap[dateStr] || null;
    const isToday  = dateStr === today;
    const isPast   = dateStr < today;
    const dow      = new Date(dateStr + 'T00:00:00').getDay();
    const isFriday = dow === 5;
    const isSat    = dow === 6;
    const isWeekend = isFriday || isSat;
    return { dayNum, dateStr, rec, isToday, isPast, isWeekend };
  });

  const workedDays  = records.length;
  const totalHours  = records.reduce((s, r) => s + (r.total_hours || 0), 0);
  const workingDays = cells.filter(c => c && !c.isWeekend && c.isPast).length;
  const missedDays  = Math.max(0, workingDays - workedDays);

  const handleDayClick = (cell) => {
    if (!cell) return;
    setShowFix(false);
    if (selected?.dateStr === cell.dateStr) { setSelected(null); return; }
    setSelected(cell);
    setFixIn(cell.rec?.clock_in ? new Date(cell.rec.clock_in).toTimeString().slice(0,5) : '');
    setFixOut(cell.rec?.clock_out ? new Date(cell.rec.clock_out).toTimeString().slice(0,5) : '');
    setFixReason('');
  };

  const submitFix = async () => {
    if (!selected || !fixReason) return;
    setFixing(true);
    const res = await api.createFixRequest(
      selected.dateStr, fixReason,
      fixIn  ? `${selected.dateStr}T${fixIn}:00`  : null,
      fixOut ? `${selected.dateStr}T${fixOut}:00` : null,
    );
    if (res.ok) {
      setShowFix(false); setFixDone(true);
      setTimeout(() => setFixDone(false), 3000);
    }
    setFixing(false);
  };

  const dayLabels = DAY_LABELS[lang] || DAY_LABELS.he;

  return (
    <div className="cal-screen">
      {/* Month nav */}
      <div className="cal-header card">
        <button className="cal-arrow" onClick={() => changeMonth(-1)}>‹</button>
        <h2 className="cal-month-name">{MONTH_NAMES[lang]?.[month-1]} {year}</h2>
        <button className="cal-arrow" onClick={() => changeMonth(1)}>›</button>
      </div>

      {/* Stats */}
      <div className="cal-stats">
        <div className="stat-box card">
          <span className="stat-num" style={{color:'var(--green)'}}>{workedDays}</span>
          <span className="stat-lbl">{t('days_worked', lang)}</span>
        </div>
        <div className="stat-box card">
          <span className="stat-num" style={{color:'var(--amber)'}}>{fmtHours(totalHours) || '0:00'}</span>
          <span className="stat-lbl">{t('total_hours', lang)}</span>
        </div>
        <div className="stat-box card">
          <span className="stat-num" style={{color:'var(--red)'}}>{missedDays}</span>
          <span className="stat-lbl">חיסורים</span>
        </div>
      </div>

      {/* Grid */}
      <div className="cal-grid-wrap card">
        {/* Day headers */}
        <div className="cal-day-headers">
          {dayLabels.map((d, i) => (
            <div key={i} className={`cal-day-hdr ${i >= 5 ? 'weekend' : ''}`}>{d}</div>
          ))}
        </div>

        {loading ? (
          <div style={{display:'flex',justifyContent:'center',padding:'32px'}}>
            <span className="spinner" />
          </div>
        ) : (
          <div className="cal-cells">
            {cells.map((cell, i) => {
              if (!cell) return <div key={i} className="cal-cell empty" />;
              const worked   = !!cell.rec?.clock_in;
              const complete = worked && !!cell.rec?.clock_out;
              const isSel    = selected?.dateStr === cell.dateStr;
              let cls = 'cal-cell';
              if (cell.isToday)  cls += ' today';
              if (isSel)         cls += ' selected';
              if (cell.isWeekend) cls += ' weekend';
              if (complete)      cls += ' worked';
              else if (worked)   cls += ' in-progress';
              else if (cell.isPast && !cell.isWeekend) cls += ' missed';

              return (
                <div key={i} className={cls} onClick={() => handleDayClick(cell)}>
                  <span className="cell-num">{cell.dayNum}</span>
                  {complete  && <span className="cell-dot" style={{background:'var(--green)'}} />}
                  {worked && !complete && <span className="cell-dot" style={{background:'var(--amber)'}} />}
                  {!worked && cell.isPast && !cell.isWeekend &&
                    <span className="cell-dot" style={{background:'var(--red)', opacity:0.5}} />}
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className="cal-legend">
          <span className="legend-item">
            <span style={{width:8,height:8,borderRadius:'50%',background:'var(--green)',display:'inline-block'}} />
            עבד
          </span>
          <span className="legend-item">
            <span style={{width:8,height:8,borderRadius:'50%',background:'var(--amber)',display:'inline-block'}} />
            פעיל
          </span>
          <span className="legend-item">
            <span style={{width:8,height:8,borderRadius:'50%',background:'var(--red)',opacity:0.6,display:'inline-block'}} />
            חיסור
          </span>
        </div>
      </div>

      {/* Selected day detail */}
      {selected && (
        <div className="day-detail card slide-up">
          <div className="day-detail-header">
            <h3 className="day-detail-date">
              {new Date(selected.dateStr + 'T00:00:00').toLocaleDateString([], {
                weekday:'long', day:'numeric', month:'long'
              })}
            </h3>
            {selected.rec?.total_hours > 0 && (
              <span className="badge badge-amber">{fmtHours(selected.rec.total_hours)}h</span>
            )}
          </div>

          {selected.rec?.clock_in ? (
            <div className="day-times">
              <div className="day-time-item">
                <span className="day-time-label">כניסה</span>
                <span className="day-time-val" style={{color:'var(--green)'}}>
                  {fmtTime(selected.rec.clock_in)}
                </span>
              </div>
              <span style={{color:'var(--text-muted)',fontSize:20}}>→</span>
              <div className="day-time-item">
                <span className="day-time-label">יציאה</span>
                <span className="day-time-val" style={{color:'var(--red)'}}>
                  {fmtTime(selected.rec.clock_out)}
                </span>
              </div>
            </div>
          ) : (
            <p className="day-no-record">לא נרשם יום עבודה</p>
          )}

          {selected.rec?.notes && (
            <p className="day-notes">{selected.rec.notes}</p>
          )}

          {selected.isPast && (
            <button
              className="btn btn-secondary btn-full"
              style={{marginTop:10}}
              onClick={() => setShowFix(!showFix)}
            >
              ✏ {t('request_fix', lang)}
            </button>
          )}

          {showFix && (
            <div className="fix-form slide-up">
              <div className="divider" />
              <div className="fix-row">
                <label className="fix-label">כניסה</label>
                <input className="input" type="time" value={fixIn} onChange={e => setFixIn(e.target.value)} />
              </div>
              <div className="fix-row">
                <label className="fix-label">יציאה</label>
                <input className="input" type="time" value={fixOut} onChange={e => setFixOut(e.target.value)} />
              </div>
              <div className="fix-row">
                <label className="fix-label">סיבה *</label>
                <textarea
                  className="input" rows={2}
                  value={fixReason}
                  onChange={e => setFixReason(e.target.value)}
                  placeholder="הסבר מדוע יש לתקן..."
                />
              </div>
              <button
                className="btn btn-primary btn-full"
                onClick={submitFix}
                disabled={fixing || !fixReason}
              >
                {fixing
                  ? <span className="spinner" style={{borderTopColor:'#000'}} />
                  : 'שלח בקשה'}
              </button>
            </div>
          )}
        </div>
      )}

      {fixDone && (
        <div className="fix-success slide-up">✓ הבקשה נשלחה למנהל</div>
      )}

      <style>{`
        .cal-screen { padding:16px; display:flex; flex-direction:column; gap:12px; animation:fadeUp 0.4s ease; }
        .cal-header { display:flex; align-items:center; padding:14px 16px; }
        .cal-arrow { background:none; border:none; color:var(--text-secondary); font-size:28px; cursor:pointer; padding:0 8px; line-height:1; transition:color 0.15s; }
        .cal-arrow:hover { color:var(--amber); }
        .cal-month-name { flex:1; text-align:center; font-family:var(--font-display); font-size:20px; font-weight:700; }
        .cal-stats { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; }
        .stat-box { text-align:center; padding:14px 8px; display:flex; flex-direction:column; gap:3px; }
        .stat-num { font-family:var(--font-display); font-size:26px; font-weight:800; line-height:1; }
        .stat-lbl { font-size:10px; color:var(--text-muted); letter-spacing:0.05em; }
        .cal-grid-wrap { padding:16px; }
        .cal-day-headers { display:grid; grid-template-columns:repeat(7,1fr); margin-bottom:8px; }
        .cal-day-hdr { text-align:center; font-size:11px; font-weight:700; color:var(--text-muted); padding:4px 0; }
        .cal-day-hdr.weekend { color:var(--red); opacity:0.6; }
        .cal-cells { display:grid; grid-template-columns:repeat(7,1fr); gap:3px; }
        .cal-cell {
          aspect-ratio:1; display:flex; flex-direction:column; align-items:center;
          justify-content:center; border-radius:8px; cursor:pointer; position:relative;
          transition:all 0.15s; border:1.5px solid transparent; gap:2px;
        }
        .cal-cell.empty { cursor:default; }
        .cell-num { font-size:13px; font-weight:600; color:var(--text-primary); line-height:1; }
        .cell-dot { width:5px; height:5px; border-radius:50%; }
        .cal-cell.today { border-color:var(--amber) !important; background:var(--amber-subtle); }
        .cal-cell.today .cell-num { color:var(--amber); font-weight:800; }
        .cal-cell.worked { background:rgba(34,197,94,0.1); }
        .cal-cell.in-progress { background:rgba(245,166,35,0.12); }
        .cal-cell.missed .cell-num { color:var(--text-muted); }
        .cal-cell.weekend .cell-num { color:var(--text-muted); opacity:0.4; }
        .cal-cell.selected { border-color:var(--amber) !important; box-shadow:0 0 0 2px rgba(245,166,35,0.4); }
        .cal-cell:not(.empty):not(.weekend):hover { border-color:var(--border-light); }
        .cal-legend { display:flex; justify-content:center; gap:16px; margin-top:12px; padding-top:12px; border-top:1px solid var(--border); }
        .legend-item { display:flex; align-items:center; gap:5px; font-size:11px; color:var(--text-muted); }
        .day-detail { padding:16px; }
        .day-detail-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }
        .day-detail-date { font-size:15px; font-weight:700; }
        .day-times { display:flex; align-items:center; gap:12px; }
        .day-time-item { flex:1; display:flex; flex-direction:column; gap:3px; }
        .day-time-label { font-size:10px; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-muted); font-weight:700; }
        .day-time-val { font-family:var(--font-display); font-size:24px; font-weight:700; }
        .day-no-record { color:var(--text-muted); font-size:13px; font-style:italic; }
        .day-notes { font-size:12px; color:var(--text-muted); font-style:italic; margin-top:10px; padding-top:10px; border-top:1px solid var(--border); }
        .fix-form { display:flex; flex-direction:column; gap:10px; margin-top:4px; }
        .fix-row { display:flex; flex-direction:column; gap:4px; }
        .fix-label { font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.06em; }
        .fix-success { background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:var(--green); padding:12px 16px; border-radius:var(--radius-md); font-size:14px; font-weight:600; text-align:center; }
      `}</style>
    </div>
  );
}
