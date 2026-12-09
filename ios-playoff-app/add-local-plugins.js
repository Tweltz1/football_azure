// `cap sync` lists only npm plugins in the app's capacitor.config.json (packageClassList), and Capacitor
// loads the native plugins named there at startup. Add the app's own plugins (ios/App/App/*.swift) too: a plugin
// missing here is invisible to the page (registerPluginInstance alone does not expose it), so list every new one.
const fs = require('fs');
const path = require('path');

const LOCAL_PLUGINS = ['AuthSessionPlugin', 'PushPlugin', 'ShowdownHapticsPlugin', 'DraftCardPlugin'];
const file = path.join(__dirname, 'ios/App/App/capacitor.config.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.packageClassList = [...new Set([...(config.packageClassList || []), ...LOCAL_PLUGINS])];
fs.writeFileSync(file, `${JSON.stringify(config, null, '\t')}\n`);
console.log(`Native plugins: ${config.packageClassList.join(', ')}`);

// The app opens on the playoff pages (server.appStartPath "playoffs"). Capacitor quits at launch (exit 1) unless
// that path exists in the copied website, though the page itself is index.html like every site route. So leave a
// folder there for the check (same as the Weltzcraft Games app).
const startDir = path.join(__dirname, 'ios/App/App/public/playoffs');
fs.mkdirSync(startDir, { recursive: true });
fs.writeFileSync(path.join(startDir, 'README.txt'), 'Placeholder so Capacitor finds the app start path; the page is /index.html.\n');
console.log('App start path: /playoffs');
