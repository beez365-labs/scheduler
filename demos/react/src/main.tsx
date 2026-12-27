import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@beez365/scheduler-react/styles.css';
import './demo.css';
import { App } from './app';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
