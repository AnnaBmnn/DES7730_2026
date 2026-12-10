import App from './App.js';
import ARApp from './ARApp.js';
import DesktopApp from './DesktopApp.js';
import translatePermissionPrompt from './PermissionPrompt.js';

// 8th Wall motion-sensor popup (iPhone) → French.
translatePermissionPrompt();

// Mobile → augmented reality with 8th Wall. Desktop → explorable 3D space.
const app = App.isMobile() ? new ARApp('camerafeed') : new DesktopApp('camerafeed');
app.start();
