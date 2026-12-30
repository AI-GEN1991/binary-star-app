import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree';
import '@fontsource-variable/bricolage-grotesque';
import './styles/app.css';
import './styles/dash.css';
import './styles/theme.css';
import App from './App';
import { startTheme } from './lib/theme';

startTheme();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
