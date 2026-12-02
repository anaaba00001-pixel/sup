import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './design.css';
import { initAnalytics } from './lib/analytics';
import './i18n';

const container = document.getElementById('root');
if (!container) throw new Error('العنصر #root غير موجود في index.html');

initAnalytics();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
