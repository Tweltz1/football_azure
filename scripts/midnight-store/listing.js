// Fills Midnight Again's App Store listing for review: version, listing text, links, category, age rating,
// content rights, copyright, App Review contact + notes, free price, countries (not mainland China), newest build.
// Does NOT submit. Env: KEY_ID, ISSUER_ID, KEY_P8, APP_REVIEW_FIRST_NAME/LAST_NAME/PHONE/EMAIL.
const { api, step } = require('./asc');

const BUNDLE = 'com.weltzcraft.midnightagain';
const VERSION = '1.0';
const one = (type, id) => ({ data: { type, id } });
const contact = {
  contactFirstName: (process.env.APP_REVIEW_FIRST_NAME || '').trim(),
  contactLastName: (process.env.APP_REVIEW_LAST_NAME || '').trim(),
  contactPhone: (process.env.APP_REVIEW_PHONE || '').trim(),
  contactEmail: (process.env.APP_REVIEW_EMAIL || '').trim(),
};
// No chat, typed text, pictures, links or purchases. Echoes are recorded walks, like a racing game's ghosts.
const ANSWERS = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE', contests: 'NONE', gamblingSimulated: 'NONE', gunsOrOtherWeapons: 'NONE',
  medicalOrTreatmentInformation: 'NONE', profanityOrCrudeHumor: 'NONE', sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE', horrorOrFearThemes: 'NONE', matureOrSuggestiveThemes: 'NONE',
  violenceCartoonOrFantasy: 'NONE', violenceRealisticProlongedGraphicOrSadistic: 'NONE', violenceRealistic: 'NONE',
  advertising: false, gambling: false, healthOrWellnessTopics: false, lootBox: false, messagingAndChat: false,
  parentalControls: false, ageAssurance: false, socialMedia: false, unrestrictedWebAccess: false, userGeneratedContent: false,
  sharedLocation: false, datingAndRelationships: false, socialMediaAgeRestricted: false,
};

const SUBTITLE = 'A carnival stuck in one night';
const PROMO = 'The clock strikes twelve and the fair starts its last night all over again. You are the only one who remembers. Find out why.';
const KEYWORDS = 'puzzle,mystery,adventure,time loop,escape,open world,story,masks,friends,co op,fair,quest,explore';
const DESCRIPTION = `It's the last night of the fair, and it won't end. Every time the clock strikes midnight, the night starts over and everyone forgets. Everyone except you.

Walk the fairground, meet the people who are stuck there, and help each one remember. Wake them all and you can stop the clock.

Team up with yourself
Rides are puzzles that run on a short loop. When the loop starts over, your last try plays back beside you as an echo. Hold a door open in one loop, then walk through it in the next.

Masks that change what you can do
Collect 18 masks with six abilities between them. The moth lights dark lamps, the frog leaps up to high places and the cat squeezes through small gaps. Wear the right one and the fair opens up in new ways.

A whole fair to explore
- 12 chapters that open up ten areas of the fair
- 26 side stories, from a runaway horse to five balloons all named Gerald
- 20 puzzle rides, 7 stalls and 8 races
- Hidden chests, secrets and lost minutes to find
- Hats and coats to win

Play with friends
Share a room code and up to four of you can walk the fair and solve rides together. You can also leave an echo behind to help somebody you'll never meet.

There is no chat, and you don't need an account. You can sign in with Apple if you want your progress on another iPhone and a list of friends. Players get made-up names, and strangers never meet live. There are no ads and no purchases.`;
const NOTES = `Thanks for reviewing Midnight Again. It's a single-player story and puzzle game with optional play with friends. No account is needed to play. Sign in with Apple is optional (Account, on the first screen): it saves progress for another iPhone and keeps a friends list, and it asks for no name or email. The account can be deleted from the same place with Delete my account. There are no purchases, ads or links to buy anything.

How to try it:
1. Start the game and walk with your thumb anywhere on the lower part of the screen. Follow the lights to Pip at the Ticket Gate. Pip's first job ends with the clock striking midnight and the night starting over, which is part of the story.
2. The first ride (the Ticket Gate) opens right after that. Rides repeat on a short loop, and your earlier tries play back as "echoes" that hold plates down for you.
3. How to play is in the pause menu at any time.

Playing with others:
- Friends: one player makes a room and shares its code. Up to four phones see each other's characters move and wave. There is no chat, voice, typed name or picture anywhere in the game.
- Strangers never meet live. On some rides a player can choose to leave an echo, which is only a recording of where their character walked for about 20 seconds. Another player's ride may play it back. It can't carry words, sound or pictures, so there is nothing to moderate.

Tickets are earned by playing and spent on hats and coats. They can't be bought. The stalls are games of skill with fixed prizes, with no chance or wagering.`;

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  let v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
  if (!v) throw new Error('no version being prepared');

  await step('attach newest build', async () => {
    for (let i = 0; i < 20; i++) {
      const b = (await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=1`)).data[0];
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
  await step('version number + copyright', async () => {
    await api(`/v1/appStoreVersions/${v.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersions', id: v.id, attributes: { versionString: VERSION, copyright: '2026 Weltzcraft Studios', releaseType: 'AFTER_APPROVAL' } } } });
    return `${VERSION}, release after approval`;
  });
  await step('content rights', () => api(`/v1/apps/${app.id}`, { method: 'PATCH', body: { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } } } }).then(() => 'does not use third-party content'));
  await step('listing text + links', async () => {
    const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    if (KEYWORDS.length > 100) throw new Error(`keywords too long (${KEYWORDS.length})`);
    await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: {
      description: DESCRIPTION, keywords: KEYWORDS, promotionalText: PROMO, supportUrl: 'https://weltzcraft.com/midnight/support', marketingUrl: 'https://weltzcraft.com/midnight/',
    } } } });
    return `description ${DESCRIPTION.length} chars, keywords ${KEYWORDS.length}`;
  });
  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data.find((x) => (x.attributes.appStoreState || x.attributes.state) !== 'READY_FOR_DISTRIBUTION');
  await step('subtitle + privacy link', async () => {
    const loc = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    await api(`/v1/appInfoLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { subtitle: SUBTITLE, privacyPolicyUrl: 'https://weltzcraft.com/midnight/privacy' } } } });
    return SUBTITLE;
  });
  await step('category', async () => {
    await api(`/v1/appInfos/${info.id}`, { method: 'PATCH', body: { data: { type: 'appInfos', id: info.id, relationships: { primaryCategory: one('appCategories', 'GAMES'), primarySubcategoryOne: one('appCategories', 'GAMES_ADVENTURE'), primarySubcategoryTwo: one('appCategories', 'GAMES_PUZZLE') } } } });
    return 'Games: Adventure, Puzzle';
  });
  await step('age rating answers', async () => {
    const decl = await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`);
    const known = decl.data.attributes;
    const attributes = Object.fromEntries(Object.entries(ANSWERS).filter(([k]) => k in known));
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
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
