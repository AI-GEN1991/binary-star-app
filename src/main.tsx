import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/mona-sans/wght.css';
import './styles/base.css';
import './styles/parts.css';
import './styles/pages.css';
import './styles/player.css';
import './styles/practice.css';
import './styles/ember.css';
import './styles/print.css';
import App from './App';
import { startTheme } from './lib/theme';

startTheme();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
