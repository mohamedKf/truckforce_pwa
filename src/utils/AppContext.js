import { createContext, useContext, useState, useEffect } from 'react';
import { isRtl } from '../utils/i18n';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [lang, setLang]   = useState(() => localStorage.getItem('lang') || 'he');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [driver, setDriver] = useState(() => {
    try { return JSON.parse(localStorage.getItem('driver') || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('driver_token') || null);

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', isRtl(lang) ? 'rtl' : 'ltr');
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const login = (driverData, tok) => {
    setDriver(driverData);
    setToken(tok);
    localStorage.setItem('driver', JSON.stringify(driverData));
    localStorage.setItem('driver_token', tok);
  };

  const logout = () => {
    setDriver(null);
    setToken(null);
    localStorage.removeItem('driver');
    localStorage.removeItem('driver_token');
  };

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <AppContext.Provider value={{ lang, setLang, theme, toggleTheme, driver, token, login, logout }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
