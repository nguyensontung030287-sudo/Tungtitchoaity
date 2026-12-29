import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Apply saved theme before initial render to prevent flash of wrong palette
try {
  const raw = window.localStorage.getItem('drip_coffee_v1_settings');
  if (raw) {
    const parsed = JSON.parse(raw) as { theme?: string };
    if (parsed.theme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }
} catch {
  // Ignore LocalStorage parsing errors on boot
}

createRoot(document.getElementById('root')!).render(<App />);
