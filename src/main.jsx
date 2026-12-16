import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Auto-reload on deployment when dynamic lazy chunk hashes change
window.addEventListener('vite:preloadError', () => {
  window.location.reload();
});

// Check for a newer production build and reload once (guarded by sessionStorage)
const checkForNewBuild = async () => {
  if (!import.meta.env.PROD || typeof __APP_BUILD_VERSION__ === 'undefined') return;
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const serverVersion = data?.version;
    if (!serverVersion || serverVersion === __APP_BUILD_VERSION__) return;

    const reloadedFor = sessionStorage.getItem('app_reloaded_version');
    if (reloadedFor === serverVersion) return;

    sessionStorage.setItem('app_reloaded_version', serverVersion);
    window.location.reload();
  } catch {
    // Ignore network/offline errors during version check
  }
};

checkForNewBuild();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkForNewBuild();
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
