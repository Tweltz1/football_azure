// `cap sync` lists only npm plugins in the app's capacitor.config.json (packageClassList), and Capacitor
// loads the native plugins named there at startup. Add the app's own plugins (ios/App/App/*.swift) too.
const fs = require('fs');
const path = require('path');

const LOCAL_PLUGINS = ['NearbyPlugin', 'AuthSessionPlugin', 'PushPlugin'];
const file = path.join(__dirname, 'ios/App/App/capacitor.config.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.packageClassList = [...new Set([...(config.packageClassList || []), ...LOCAL_PLUGINS])];
fs.writeFileSync(file, `${JSON.stringify(config, null, '\t')}\n`);
console.log(`Native plugins: ${config.packageClassList.join(', ')}`);

// Update prompt (frontend/src/native/appUpdate.js): tell the page which App Store app this is and its version,
// so it can compare with weltzcraft.com/api/app-versions.
const pbx = fs.readFileSync(path.join(__dirname, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
const appVersion = (/MARKETING_VERSION = ([0-9.]+);/.exec(pbx) || [])[1] || '';
fs.writeFileSync(path.join(__dirname, 'ios/App/App/public/app-build.json'), `${JSON.stringify({ app: 'hoodleague', version: appVersion })}\n`);
console.log(`App version for the update prompt: ${appVersion || '(not found)'}`);
