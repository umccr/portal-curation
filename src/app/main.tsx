import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { handleStaleChunk } from './stale-chunk-reload';
import './styles/globals.css';
import 'react-loading-skeleton/dist/skeleton.css';

window.addEventListener('vite:preloadError', (event) =>
  handleStaleChunk(event, sessionStorage, Date.now(), () => window.location.reload())
);

createRoot(document.getElementById('root')!).render(<App />);
