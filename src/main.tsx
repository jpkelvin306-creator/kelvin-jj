import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Regista o Service Worker para cache offline e atualizações automáticas silenciosas
registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);
