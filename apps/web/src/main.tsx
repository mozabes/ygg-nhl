import '@fontsource/saira-condensed/700.css';
import '@fontsource/saira/400.css';
import '@fontsource/saira/600.css';
import '@fontsource/roboto-mono/400.css';
import '@fontsource/roboto-mono/600.css';
import '@mozabes/ygg-ui/styles';
import '@mozabes/ygg-sports/ui/layout.css';
import '@mozabes/ygg-sports/ui/content.css';
import './styles/theme.css';
import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initTheme } from './lib/theme';

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
