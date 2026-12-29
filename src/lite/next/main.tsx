import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import NextApp from './NextApp';
import '../lite.css';
import './next.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NextApp />
  </StrictMode>,
);
