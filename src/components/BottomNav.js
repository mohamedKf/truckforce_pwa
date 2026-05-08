import { t } from '../utils/i18n';
import { useApp } from '../utils/AppContext';

const NAV = [
  { id:'clock',    icon:'⏱', key:'nav_clock' },
  { id:'routes',   icon:'🗺', key:'nav_routes' },
  { id:'crane',    icon:'🏗', key:'nav_crane' },
  { id:'calendar', icon:'📅', key:'nav_calendar' },
  { id:'docs',     icon:'📂', key:'nav_docs' },
];

export default function BottomNav({ active, onChange }) {
  const { lang } = useApp();
  return (
    <nav className="bnav">
      {NAV.map(item => (
        <button key={item.id} className={`bnav-item ${active===item.id?'active':''}`} onClick={() => onChange(item.id)}>
          <span className="bnav-icon">{item.icon}</span>
          <span className="bnav-label">{t(item.key,lang)}</span>
          {active===item.id && <span className="bnav-pip" />}
        </button>
      ))}
      <style>{`
        .bnav { position:fixed; bottom:0; left:0; right:0; height:var(--nav-h); background:rgba(17,17,17,0.92); border-top:1px solid var(--border); display:flex; z-index:100; padding-bottom:env(safe-area-inset-bottom); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); }
        [data-theme="light"] .bnav { background:rgba(255,255,255,0.92); }
        .bnav-item { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; background:none; border:none; cursor:pointer; padding:8px 4px; position:relative; -webkit-tap-highlight-color:transparent; transition:all 0.2s; }
        .bnav-icon { font-size:21px; line-height:1; transition:transform 0.2s cubic-bezier(0.34,1.56,0.64,1); }
        .bnav-item.active .bnav-icon { transform:scale(1.2); }
        .bnav-label { font-size:10px; color:var(--text-3); transition:color 0.15s; font-weight:500; white-space:nowrap; }
        .bnav-item.active .bnav-label { color:var(--amber); font-weight:700; }
        .bnav-pip { position:absolute; bottom:6px; width:4px; height:4px; border-radius:50%; background:var(--amber); }
      `}</style>
    </nav>
  );
}
