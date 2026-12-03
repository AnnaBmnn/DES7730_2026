import App from './App.js';
import ARApp from './ARApp.js';
import DesktopApp from './DesktopApp.js';

// Mobile → augmented reality with 8th Wall. Desktop → explorable 3D space.
const app = App.isMobile() ? new ARApp('camerafeed') : new DesktopApp('camerafeed');
app.start();
