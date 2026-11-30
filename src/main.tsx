import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './styles/lounge.css';
import './styles/arena-final.css';
import './styles/stage45.css';
import './styles/stage46.css';
import './styles/stage47.css';
import './styles/stage48.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
