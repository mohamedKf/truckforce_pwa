import { useState } from 'react';
import { useApp } from '../utils/AppContext';
import { t, langs } from '../utils/i18n';
import api from '../services/api';

export default function LoginScreen() {
  const { lang, setLang, login } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [serverUrl, setServerUrl] = useState(() => localStorage.getItem('server_url') || 'https://truckforce-production.up.railway.app');
  const [showServer, setShowServer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoading(true); setError('');
    const clean = serverUrl.replace(/\/+$/, '');
    localStorage.setItem('server_url', clean);
    try {
      const res = await api.login(username, password);
      if (res.ok) { login(res.data.driver, res.data.token); }
      else setError(res.data?.error || 'Login failed');
    } catch { setError('Cannot connect to server'); }
    setLoading(false);
  };

  return (
    <div className="login-root">
      <div className="login-noise" />
      <div className="login-orb login-orb-1" />
      <div className="login-orb login-orb-2" />

      <div className="login-inner fade-up">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-icon-wrap">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="10" fill="#F5A623"/>
              <path d="M6 20h20M6 20l3-8h14l3 8M10 20v3M22 20v3M4 20h24" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="11" cy="24" r="2" fill="#000"/>
              <circle cx="21" cy="24" r="2" fill="#000"/>
            </svg>
          </div>
          <div>
            <h1 className="login-title">TruckForce</h1>
            <p className="login-sub">Driver Portal</p>
          </div>
        </div>

        {/* Lang */}
        <div className="login-langs">
          {Object.entries(langs).map(([code, label]) => (
            <button key={code} className={`llang ${lang===code?'active':''}`} onClick={() => setLang(code)}>{label}</button>
          ))}
        </div>

        {/* Form */}
        <form className="login-form" onSubmit={handleLogin}>
          <div className="lfield">
            <label className="llabel">{t('username', lang)}</label>
            <input className="input" type="text" value={username} onChange={e => setUsername(e.target.value)} autoCapitalize="none" />
          </div>
          <div className="lfield">
            <label className="llabel">{t('password', lang)}</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && <div className="lerr">{error}</div>}
          <button className="btn btn-primary btn-full lsubmit" type="submit" disabled={loading}>
            {loading ? <span className="spinner" style={{borderTopColor:'#000'}} /> : t('sign_in', lang)}
          </button>
        </form>

        <button className="lserver-toggle" onClick={() => setShowServer(!showServer)}>
          {showServer ? '▲' : '▼'} {t('server_url', lang)}
        </button>
        {showServer && (
          <div className="lserver-input slide-up">
            <input className="input" type="url" value={serverUrl} onChange={e => setServerUrl(e.target.value)} placeholder="https://..." />
          </div>
        )}
      </div>

      <style>{`
        .login-root { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; position:relative; overflow:hidden; background:var(--bg); }
        .login-noise { position:fixed; inset:0; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E"); opacity:.4; pointer-events:none; }
        .login-orb { position:fixed; border-radius:50%; filter:blur(80px); pointer-events:none; }
        .login-orb-1 { width:400px; height:400px; background:rgba(245,166,35,0.08); top:-100px; left:-100px; }
        .login-orb-2 { width:300px; height:300px; background:rgba(245,166,35,0.05); bottom:-50px; right:-50px; }
        .login-inner { width:100%; max-width:380px; position:relative; z-index:1; display:flex; flex-direction:column; gap:18px; }
        .login-logo { display:flex; align-items:center; gap:14px; margin-bottom:8px; }
        .login-icon-wrap { width:52px; height:52px; display:flex; align-items:center; justify-content:center; border-radius:14px; background:var(--surface); border:1px solid var(--border); flex-shrink:0; }
        .login-title { font-family:var(--font-display); font-size:28px; font-weight:800; letter-spacing:-0.02em; color:var(--text-1); }
        .login-sub { font-size:12px; color:var(--text-3); letter-spacing:0.08em; text-transform:uppercase; margin-top:2px; }
        .login-langs { display:flex; gap:6px; }
        .llang { padding:6px 14px; border-radius:20px; border:1px solid var(--border); background:transparent; color:var(--text-2); font-size:13px; cursor:pointer; transition:all 0.15s; font-family:var(--font-body); }
        .llang.active { background:var(--amber); color:#000; border-color:var(--amber); font-weight:700; }
        .login-form { background:var(--surface); border:1px solid var(--border); border-radius:var(--r-xl); padding:22px; display:flex; flex-direction:column; gap:14px; }
        .lfield { display:flex; flex-direction:column; gap:6px; }
        .llabel { font-size:11px; font-weight:600; color:var(--text-3); letter-spacing:0.08em; text-transform:uppercase; }
        .lerr { background:var(--red-dim); border:1px solid rgba(239,68,68,0.2); color:var(--red); padding:10px 14px; border-radius:var(--r-sm); font-size:13px; }
        .lsubmit { height:48px; font-size:15px; font-family:var(--font-display); font-weight:700; letter-spacing:0.02em; }
        .lserver-toggle { background:none; border:none; color:var(--text-3); font-size:12px; cursor:pointer; font-family:var(--font-body); padding:4px; transition:color 0.15s; }
        .lserver-toggle:hover { color:var(--amber); }
        .lserver-input { margin-top:-6px; }
      `}</style>
    </div>
  );
}
