/* ==========================================
   Copyright (c) 2026 Ansh (AnsHh9094). All rights reserved.
   This code is the exclusive property of Ansh.
   Unauthorized copying, modification, or distribution is strictly prohibited.
   ========================================== */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
