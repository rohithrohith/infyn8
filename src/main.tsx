import { createRoot } from 'react-dom/client';
import App from './App';

import './styles/global.scss'
import './styles/video-player.scss'

// No StrictMode here: the playground toggles it around the players.
createRoot(document.getElementById('root')!).render(<App />);
