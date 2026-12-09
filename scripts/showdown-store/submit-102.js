// Fantasy Playoff Showdown 1.0.2 (Tyler 2026-12-08 20:30Z "Push the new update to Apple"; 1.0.1 was already IN_REVIEW):
// makes the 1.0.2 version if needed, fills What's New + review notes, then runs submit.js with VERSION 1.0.2 and the
// newest 1.0.2 build. Apple takes one version in review at a time, so run it once 1.0.1 is approved (or rejected).
const { api, step } = require('./asc');

const BUNDLE = 'com.weltzcraft.playoffs';
const VERSION = '1.0.2';
const WHATS_NEW = [
  'New Live tab after the draft: this round\'s scoreboard, every game and whose players are on the field, updating live',
  'Draft room opens 30 minutes before the draft so you can see who is here, and the draft can start on its own at the set time',
  'Alerts on draft day, an hour before the draft, and 30 minutes before your players kick off',
  'Before the draft, Home shows bowl games, the draft order so far and the NFL playoff picture',
  'Swap your bowl game, and organizers can assign or reset bowl games',
  'Organizers pick which bowl games the league uses from every bowl, and bowl lists sort by date or name',
  'Draft grades: every team gets a letter grade and a one-line roast when the draft ends',
  'React to picks with fire, laugh or trash, and pick a walk-up GIF for your team',
  'Player rankings now use projected points and how far each team is expected to go in the playoffs',
  'Organizers picking for another team see whose pick it is, and can swap any player into a pick',
  'Organizers can change the draft order right from Home',
  'Send yourself a test alert from Account to check alerts work',
  'New Chat tab with unread count, and pull down on any screen to refresh',
  'Draft queue: star players you want and auto-pick takes them first',
  'Lock Screen draft card shows who is on the clock and when you pick, and Account shows a sample card',
  'Send GIFs and photos in league chat, and @mention teams to alert them',
  'Edit your team name, color and picture, or leave a league',
  'A full playoff bracket that reseeds as teams win',
  'Live points every minute during games',
].join('\n');
const MORE_NOTES = `

New in 1.0.2: a draft room that opens 30 minutes before the set draft time (members check in, the draft can start on its own at that time), timed alerts (draft day, 1 hour before, 30 minutes before kickoff), leave a league / organizer removes a team, and organizer tools to assign or reset bowl games, draft grades with a one-line roast (fixed, pre-written lines about the fantasy picks themselves, no AI, no put-downs of real people), emoji reactions on picks (fire, laugh, trash), and a walk-up GIF per team from GIPHY limited to G and PG. No new data collection; no money or betting in the app.

Widgets: there is no Home Screen widget. The widget extension only provides a Live Activity (Lock Screen / Dynamic Island draft card) on iPhone during a live draft; iPad does not show Live Activities. Quickest way to see it on an iPhone: Account (bottom of the Leagues screen) > Show a sample draft card, then lock the phone; it shows for 2 minutes. If Live Activities are off for the app, the screen says so (Settings > Showdown > Live Activities). In a real draft: Start a league, More > Setup, pick a few NFL playoff teams and Save, add a second fantasy team and Save, tap Start the draft, then lock the phone.`;
const contact = {
  contactFirstName: (process.env.APP_REVIEW_FIRST_NAME || '').trim(),
  contactLastName: (process.env.APP_REVIEW_LAST_NAME || '').trim(),
  contactPhone: (process.env.APP_REVIEW_PHONE || '').trim(),
  contactEmail: (process.env.APP_REVIEW_EMAIL || '').trim(),
};

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  const list = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  let v = list.find((x) => x.attributes.versionString === VERSION);
  if (!v) {
    await step(`create version ${VERSION}`, async () => { v = (await api('/v1/appStoreVersions', { method: 'POST', body: {
      data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' },
        relationships: { app: { data: { type: 'apps', id: app.id } } } },
    } })).data; return v.attributes.appStoreState; });
    if (!v) throw new Error('could not make the version');
  }
  console.log(`Version ${VERSION}: ${v.attributes.appStoreState}`);
  await step("What's New", async () => {
    const locs = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=20`)).data;
    for (const l of locs) {
      await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: WHATS_NEW } } } });
    }
    return `${locs.length} language(s)`;
  });
  await step('App Review notes', async () => {
    const live = list.find((x) => x.attributes.versionString === '1.0.1') || list.find((x) => x.attributes.appStoreState === 'READY_FOR_SALE');
    const old = live ? await api(`/v1/appStoreVersions/${live.id}/appStoreReviewDetail`).catch(() => null) : null;
    const base = (old && old.data && old.data.attributes.notes) || '';
    const notes = base.split('\n\nNew in 1.0.2')[0] + MORE_NOTES;
    const missing = Object.values(contact).some((x) => !x);
    const attributes = { ...(missing ? {} : contact), demoAccountRequired: false, notes };
    const d = await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null);
    if (d && d.data) await api(`/v1/appStoreReviewDetails/${d.data.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.data.id, attributes } } });
    else await api('/v1/appStoreReviewDetails', { method: 'POST', body: { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } } });
    return `${notes.length} chars${missing ? ', contact missing' : ''}`;
  });
})().then(() => {
  global.beforeAttach = async (ver) => {
    const locs = (await api(`/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=20`)).data;
    for (const l of locs) await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: WHATS_NEW } } } });
    return `${locs.length} language(s)`;
  };
  process.env.SHOWDOWN_VERSION = VERSION;
  process.env.MIN_BUILD = process.env.MIN_BUILD || '61';
  require('./submit');
}).catch((e) => { console.log('FAIL', e.message); process.exit(1); });
