import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initAntiInspect} from './lib/anti-inspect';
import './index.css';

initAntiInspect();

createRoot(document.getElementById('root')!).render(<App />);
