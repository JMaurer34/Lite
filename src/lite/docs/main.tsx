import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import DocsPage from './DocsPage';
import '../listing/listing.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DocsPage />
  </StrictMode>,
);
