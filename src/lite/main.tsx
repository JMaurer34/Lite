import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import LiteApp from './LiteApp';
import './lite.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LiteApp />
  </StrictMode>,
);
