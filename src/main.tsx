/* ==========================================
   Copyright (c) 2026 Ansh (AnsHh9094). All rights reserved.
   This code is the exclusive property of Ansh.
   Unauthorized copying, modification, or distribution is strictly prohibited.
   ========================================== */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

console.info('%c© 2026 Ansh (AnsHh9094). All rights reserved.', 'color: #00f0ff; font-size: 16px; font-weight: bold; background: #000; padding: 10px; border-radius: 5px;');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
