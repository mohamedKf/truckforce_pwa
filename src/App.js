import { useState } from 'react';
import { AppProvider, useApp } from './utils/AppContext';
import LoginScreen    from './screens/LoginScreen';
import ClockScreen    from './screens/ClockScreen';
import RoutesScreen   from './screens/RoutesScreen';
import CraneScreen    from './screens/CraneScreen';
import CalendarScreen from './screens/CalendarScreen';
import DocsScreen     from './screens/DocsScreen';
import BottomNav      from './components/BottomNav';
import { t }          from './utils/i18n';
import './styles/globals.css';

const SCREEN_TITLES = {
  clock: 'nav_clock', routes: 'nav_routes', crane: 'nav_crane',
  calendar: 'nav_calendar', docs: 'nav_docs',
};

function AppShell() {
  const { driver, logout, lang, setLang, theme, toggleTheme } = useApp();
  const [screen, setScreen] = useState('clock');
  const [menu, setMenu] = useState(false);

  if (!driver) return <LoginScreen />;

  const initials = (driver.full_name||'D').trim().split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const screens = { clock:<ClockScreen/>, routes:<RoutesScreen/>, crane:<CraneScreen/>, calendar:<CalendarScreen/>, docs:<DocsScreen/> };

  return (
    <div className="shell">
      <header className="shell-header">
        <div className="shell-brand">
          <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#F5A623"/>
            <path d="M6 20h20M6 20l3-8h14l3 8M10 20v3M22 20v3" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="11" cy="24" r="2" fill="#000"/>
            <circle cx="21" cy="24" r="2" fill="#000"/>
          </svg>
          <span className="shell-title">{t(SCREEN_TITLES[screen], lang)}</span>
        </div>
        <div className="shell-actions">
          <button className="shell-icon-btn" onClick={toggleTheme}>{theme==='dark'?'☀':'🌙'}</button>
          <button className="shell-avatar" onClick={() => setMenu(!menu)}>{initials}</button>
        </div>
      </header>

      {menu && (
        <div className="shell-menu card slide-up" onClick={e => e.stopPropagation()}>
          <div className="smenu-profile">
            <div className="smenu-av">{initials}</div>
            <div><p className="smenu-name">{driver.full_name}</p><p className="smenu-un">@{driver.username}</p></div>
          </div>
          <div className="divider" />
          <div className="smenu-langs">
            {[['he','עב'],['ar','عر'],['ru','Ру']].map(([c,l]) => (
              <button key={c} className={`llang ${lang===c?'active':''}`} onClick={() => { setLang(c); setMenu(false); }}>{l}</button>
            ))}
          </div>
          <div className="divider" />
          <button className="btn btn-danger btn-full" onClick={logout}>{t('logout',lang)}</button>
        </div>
      )}

      {menu && <div className="shell-overlay" onClick={() => setMenu(false)} />}

      <main className="shell-main">{screens[screen]}</main>
      <BottomNav active={screen} onChange={s => { setScreen(s); setMenu(false); }} />

      <style>{`
        .shell { min-height:100vh; display:flex; flex-direction:column; background:var(--bg); }
        .shell-header { position:sticky; top:0; z-index:50; height:var(--header-h); display:flex; align-items:center; justify-content:space-between; padding:0 16px; background:rgba(8,8,8,0.85); border-bottom:1px solid var(--border); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); }
        [data-theme="light"] .shell-header { background:rgba(255,255,255,0.85); }
        .shell-brand { display:flex; align-items:center; gap:10px; }
        .shell-title { font-family:var(--font-display); font-size:16px; font-weight:700; color:var(--text-1); }
        .shell-actions { display:flex; align-items:center; gap:8px; }
        .shell-icon-btn { width:34px; height:34px; border-radius:50%; border:1px solid var(--border); background:var(--surface-2); cursor:pointer; font-size:15px; display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color:transparent; }
        .shell-avatar { width:34px; height:34px; border-radius:50%; background:var(--amber); color:#000; font-weight:800; font-size:13px; border:none; cursor:pointer; font-family:var(--font-display); -webkit-tap-highlight-color:transparent; }
        .shell-menu { position:fixed; top:calc(var(--header-h)+8px); right:12px; width:230px; z-index:200; padding:16px; display:flex; flex-direction:column; gap:12px; }
        .shell-overlay { position:fixed; inset:0; z-index:199; }
        .smenu-profile { display:flex; align-items:center; gap:12px; }
        .smenu-av { width:40px; height:40px; border-radius:50%; background:var(--amber); color:#000; font-weight:800; font-size:14px; display:flex; align-items:center; justify-content:center; font-family:var(--font-display); flex-shrink:0; }
        .smenu-name { font-weight:700; font-size:14px; }
        .smenu-un { font-size:12px; color:var(--text-3); }
        .smenu-langs { display:flex; gap:6px; }
        .llang { flex:1; padding:7px 4px; border-radius:var(--r-sm); border:1px solid var(--border); background:transparent; color:var(--text-2); font-size:13px; cursor:pointer; transition:all 0.15s; font-family:var(--font-body); }
        .llang.active { background:var(--amber); color:#000; border-color:var(--amber); font-weight:700; }
        .shell-main { flex:1; overflow-y:auto; padding-bottom:calc(var(--nav-h)+16px); -webkit-overflow-scrolling:touch; }
      `}</style>
    </div>
  );
}

export default function App() {
  return <AppProvider><AppShell /></AppProvider>;
}
