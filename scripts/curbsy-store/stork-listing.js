// Fills Stork View's App Store listing for review: version number, listing text, links, category, age rating,
// content rights, copyright, App Review contact + notes, free price, countries (not mainland China), and the
// newest build. Does NOT submit. Env: KEY_ID, ISSUER_ID, KEY_P8, APP_REVIEW_FIRST_NAME/LAST_NAME/PHONE/EMAIL.
const { api, step } = require('./asc');

const BUNDLE = 'com.tweltz1.backseatview';
const VERSION = '1.1';
const one = (type, id) => ({ data: { type, id } });
const contact = {
  contactFirstName: (process.env.APP_REVIEW_FIRST_NAME || '').trim(),
  contactLastName: (process.env.APP_REVIEW_LAST_NAME || '').trim(),
  contactPhone: (process.env.APP_REVIEW_PHONE || '').trim(),
  contactEmail: (process.env.APP_REVIEW_EMAIL || '').trim(),
};
const QUIET = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE', contests: 'NONE', gamblingSimulated: 'NONE', gunsOrOtherWeapons: 'NONE',
  medicalOrTreatmentInformation: 'NONE', profanityOrCrudeHumor: 'NONE', sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE', horrorOrFearThemes: 'NONE', matureOrSuggestiveThemes: 'NONE',
  violenceCartoonOrFantasy: 'NONE', violenceRealisticProlongedGraphicOrSadistic: 'NONE', violenceRealistic: 'NONE',
  advertising: false, gambling: false, healthOrWellnessTopics: false, lootBox: false, messagingAndChat: false,
  parentalControls: false, ageAssurance: false, socialMedia: false, unrestrictedWebAccess: false, userGeneratedContent: false,
  sharedLocation: false, datingAndRelationships: false, socialMediaAgeRestricted: false,
};

const SUBTITLE = 'Baby monitor for home and car';
const PROMO = 'Turn a spare iPhone into a baby monitor. Hear and see your baby at home, on your Apple Watch, on CarPlay or on a Tesla screen.';
const KEYWORDS = 'baby monitor,baby cam,nursery,crib,car seat,carplay,tesla,sleep log,white noise,lullaby,watch';
const DESCRIPTION = `Stork View turns the iPhones you already have into a baby monitor, at home and in the car. No subscription, no ads, and no account needed.

AT HOME
- Baby phone: leave a spare iPhone by the crib. It listens, and can show the baby on camera.
- Parent phone: hear and see the baby from your own iPhone, even with it locked.
- Alerts for crying, fussing, moving or any sound, with a Lock Screen card that shows what the baby is doing.
- Sleeping or awake: the camera notices when the baby's eyes are closed or open.
- Talk to the baby, play soothing sounds (lullaby, ocean, white noise, fireplace or your own recording), and turn on a soft night light on the baby phone.
- Auto-soothe: start a soothing sound by itself when the baby cries.
- Night views for dark rooms on iPhones with Face ID.
- Away from home: listen over the internet after pairing once at home, encrypted on your phones.

APPLE WATCH
- Leave your iPhone in the baby's room and see, hear and feel crying alerts on your Apple Watch.

IN THE CAR
- CarPlay: a baby card with a fresh picture on your CarPlay Dashboard, with one iPhone or two.
- Tesla: show the back seat on the Tesla's own screen. Live while parked, a photo every 5 seconds while driving.
- Car-seat watcher: one iPhone that plays a soft lullaby chime when the baby falls asleep and a ping when they wake up.
- A reminder to check the back seat when CarPlay disconnects.

MORE
- Sleep log: when the baby fell asleep, woke up and cried, with a good morning summary.
- Moments: save photos and short clips of your baby, and a clip when crying starts.
- Siri and Shortcuts: "Start the baby monitor in Stork View".

Pictures and sound go straight between your own devices. Photos and clips stay on your phone. Sign in with Apple or Google if you want your sleep log and settings backed up for a new phone (optional).

Stork View is not a medical or safety device. Always follow safe sleep guidance, check on your baby in person, and never leave a child alone in a car.`;
const NOTES = `No account needed: every feature works without signing in. Stork View is free with no in-app purchases.

Optional sign-in (More tab > Account): Sign in with Apple or Google, only to back up the sleep log and settings to a new phone. Any Apple ID works, so no demo account is needed. Delete account is in the same place (More > Account > Delete account) and deletes the account and its backup right away.

Most modes pair two of the user's own devices (e.g. Baby phone + Parent phone) over the local network / peer-to-peer Wi-Fi, AirDrop-style: tap the other phone in the nearby list, then Allow. To try it with ONE device: on the start screen pick "Car-seat watcher" (camera + microphone on this phone, chimes when the baby falls asleep or wakes), or tap "See example" on any card to see what each mode looks like.

Apple Watch: with the iPhone running Baby phone or Parent phone, open Stork View on the paired Watch to see the status and picture, hear the sound and get wrist taps on crying.
CarPlay: the baby card is our Live Activity, shown on the CarPlay Dashboard (iOS 26) and the Lock Screen. Apple doesn't allow live video in CarPlay, so it shows snapshots.
Tesla: in a car's web browser, weltzcraft.com/storkview/car with the 6-digit code shown in "Tesla camera" mode, then Allow on the iPhone. Traffic goes through a relay encrypted end to end between the iPhone and the page; nothing is stored.

Not a medical device: the breathing readout is labeled an estimate, and the Beta breathing alert is off by default and clearly says it is not an apnea/SIDS monitor. Without sign-in nothing is collected. With the optional sign-in we keep the email and the sleep log/settings backup, used only for the backup (App Privacy says so).`;

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  let v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
  if (!v) throw new Error('no version being prepared');

  await step('version number + copyright', async () => {
    await api(`/v1/appStoreVersions/${v.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersions', id: v.id, attributes: { versionString: VERSION, copyright: '2026 Weltzcraft Studios', releaseType: 'AFTER_APPROVAL' } } } });
    return `${VERSION}, release after approval`;
  });
  await step('content rights', () => api(`/v1/apps/${app.id}`, { method: 'PATCH', body: { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } } } }).then(() => 'does not use third-party content'));
  await step('listing text + links', async () => {
    const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    if (KEYWORDS.length > 100) throw new Error(`keywords too long (${KEYWORDS.length})`);
    await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: {
      description: DESCRIPTION, keywords: KEYWORDS, promotionalText: PROMO, supportUrl: 'https://weltzcraft.com/storkview/support', marketingUrl: 'https://weltzcraft.com',
    } } } });
    return `description ${DESCRIPTION.length} chars, keywords ${KEYWORDS.length}`;
  });
  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data.find((x) => (x.attributes.appStoreState || x.attributes.state) !== 'READY_FOR_DISTRIBUTION');
  await step('subtitle + privacy link', async () => {
    const loc = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    await api(`/v1/appInfoLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { subtitle: SUBTITLE, privacyPolicyUrl: 'https://weltzcraft.com/storkview/privacy' } } } });
    return SUBTITLE;
  });
  await step('category', async () => {
    await api(`/v1/appInfos/${info.id}`, { method: 'PATCH', body: { data: { type: 'appInfos', id: info.id, relationships: { primaryCategory: one('appCategories', 'LIFESTYLE'), secondaryCategory: one('appCategories', 'UTILITIES') } } } });
    return 'Lifestyle, secondary Utilities';
  });
  await step('age rating answers', async () => {
    const decl = await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`);
    const known = decl.data.attributes;
    const attributes = Object.fromEntries(Object.entries(QUIET).filter(([k]) => k in known));
    await api(`/v1/ageRatingDeclarations/${decl.data.id}`, { method: 'PATCH', body: { data: { type: 'ageRatingDeclarations', id: decl.data.id, attributes } } });
    const after = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
    const open = Object.entries(after).filter(([k, x]) => x === null && !/kidsAgeBand|gracRating|developerAgeRatingInfoUrl/.test(k)).map(([k]) => k);
    return `set ${Object.keys(attributes).length}; still blank: ${open.join(',') || 'none'}`;
  });
  await step('App Review contact + notes', async () => {
    const missing = Object.entries(contact).filter(([, x]) => !x).map(([k]) => k);
    const attributes = { ...(missing.length ? {} : contact), demoAccountRequired: false, notes: NOTES };
    const d = await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null);
    if (d && d.data) await api(`/v1/appStoreReviewDetails/${d.data.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.data.id, attributes } } });
    else await api('/v1/appStoreReviewDetails', { method: 'POST', body: { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: one('appStoreVersions', v.id) } } } });
    return missing.length ? `notes set; contact missing: ${missing.join(',')}` : 'contact + notes set';
  });
  await step('price (free)', async () => {
    const has = await api(`/v1/apps/${app.id}/appPriceSchedule?include=manualPrices`).then((r) => (r.included || []).some((x) => x.type === 'appPrices')).catch(() => false);
    if (has) return 'already set';
    let free = null;
    let next = `/v1/apps/${app.id}/appPricePoints?filter[territory]=USA&limit=200`;
    while (next && !free) { const r = await api(next); free = r.data.find((p) => Number(p.attributes.customerPrice) === 0); next = r.links?.next || null; }
    await api('/v1/appPriceSchedules', { method: 'POST', body: {
      data: { type: 'appPriceSchedules', relationships: { app: one('apps', app.id), baseTerritory: one('territories', 'USA'), manualPrices: { data: [{ type: 'appPrices', id: '${p1}' }] } } },
      included: [{ type: 'appPrices', id: '${p1}', attributes: { startDate: null }, relationships: { appPricePoint: one('appPricePoints', free.id) } }],
    } });
    return 'free';
  });
  await step('countries (all but mainland China)', async () => {
    const has = await api(`/v1/apps/${app.id}/appAvailabilityV2`).then(() => true).catch(() => false);
    if (has) return 'already set';
    const lands = [];
    let next = '/v1/territories?limit=200';
    while (next) { const r = await api(next); lands.push(...r.data.map((t) => t.id)); next = r.links?.next || null; }
    const ids = lands.map((t, i) => ({ t, id: `\${t${i}}` }));
    await api('/v2/appAvailabilities', { method: 'POST', body: {
      data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { app: one('apps', app.id), territoryAvailabilities: { data: ids.map((x) => ({ type: 'territoryAvailabilities', id: x.id })) } } },
      included: ids.map((x) => ({ type: 'territoryAvailabilities', id: x.id, attributes: { available: x.t !== 'CHN' }, relationships: { territory: one('territories', x.t) } })),
    } });
    return `${lands.length - 1} of ${lands.length} territories`;
  });
  await step('attach newest build', async () => {
    for (let i = 0; i < 20; i++) {
      const b = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&sort=-uploadedDate&limit=1`)).data[0];
      if (b && b.attributes.processingState === 'VALID') {
        if (b.attributes.usesNonExemptEncryption !== false) {
          await api(`/v1/builds/${b.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id, attributes: { usesNonExemptEncryption: false } } } });
        }
        await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', b.id) });
        return `build ${b.attributes.version}`;
      }
      console.log(`  waiting for the build to finish processing (${b ? b.attributes.processingState : 'none yet'})`);
      await new Promise((r) => setTimeout(r, 30000));
    }
    throw new Error('no processed build yet');
  });
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
