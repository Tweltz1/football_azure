// Fills Fantasy Playoff Showdown's App Store listing for review: version, listing text, links, category, age rating,
// content rights, copyright, App Review contact + notes, free price, countries (not mainland China), newest build.
// Does NOT submit (submit.js does). Env: KEY_ID, ISSUER_ID, KEY_P8, APP_REVIEW_FIRST_NAME/LAST_NAME/PHONE/EMAIL.
const { api, step } = require('./asc');

const BUNDLE = 'com.weltzcraft.playoffs';
const VERSION = '1.0';
const one = (type, id) => ({ data: { type, id } });
const contact = {
  contactFirstName: (process.env.APP_REVIEW_FIRST_NAME || '').trim(),
  contactLastName: (process.env.APP_REVIEW_LAST_NAME || '').trim(),
  contactPhone: (process.env.APP_REVIEW_PHONE || '').trim(),
  contactEmail: (process.env.APP_REVIEW_EMAIL || '').trim(),
};
// Draft chat between league members: messaging + user-generated content (with filter, report, hide, delete).
const ANSWERS = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE', contests: 'NONE', gamblingSimulated: 'NONE', gunsOrOtherWeapons: 'NONE',
  medicalOrTreatmentInformation: 'NONE', profanityOrCrudeHumor: 'NONE', sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE', horrorOrFearThemes: 'NONE', matureOrSuggestiveThemes: 'NONE',
  violenceCartoonOrFantasy: 'NONE', violenceRealisticProlongedGraphicOrSadistic: 'NONE', violenceRealistic: 'NONE',
  advertising: false, gambling: false, healthOrWellnessTopics: false, lootBox: false, messagingAndChat: true,
  parentalControls: false, ageAssurance: false, socialMedia: false, unrestrictedWebAccess: false, userGeneratedContent: true,
  sharedLocation: false, datingAndRelationships: false, socialMediaAgeRestricted: false,
};

const SUBTITLE = 'Playoff fantasy football draft';
const PROMO = 'Draft pro football playoff players with your friends, then follow every game together until the championship.';
const KEYWORDS = 'fantasy football,playoff fantasy,draft,snake draft,league,bracket,postseason,football,friends,group';
const DESCRIPTION = `Fantasy Playoff Showdown is fantasy football for the playoffs. Your group drafts players from the playoff teams, and every point they score counts until the championship game.

DRAFT TOGETHER
- Start a league and share a short code, or join one with a code from your organizer
- Snake draft with a pick clock and auto-pick, so the draft keeps moving
- Filter players by position or team, see injuries, and watch the draft board fill up
- Pick alerts when the draft starts and when you're on the clock
- Practice first with a mock draft against the computer

GAME DAY
- Every playoff game in kickoff order, with your players and their points
- Live scores while games are on
- Your team, round by round, with players marked once their team is out

STANDINGS
- League standings after every round
- The playoff race and a bracket you can fill out
- Weekly challenges and a championship score guess

Light and dark mode. Sign in with Apple, Google or email. Not on an iPhone? Your league works in any web browser at hood-league.com/playoffs.

Fantasy Playoff Showdown is free with no ads or in-app purchases. It is not affiliated with or endorsed by the NFL or any team.`;
const NOTES = `Thanks for reviewing Fantasy Playoff Showdown. It's a free fantasy league for groups of friends: they draft players from the pro football playoff teams and compare points. There are no payments, wagering, prizes, ads or in-app purchases in the app.

How to try it:
1. On the welcome screen, tap "Look around the demo league" to see a full league without signing in (a replay of last season's playoffs with 15 teams: Home, My team, Draft, Standings, More).
2. Or Sign in with Apple (any Apple ID works, so no demo account is needed). The demo league is also listed on the Leagues screen.
3. To try a draft yourself: open the demo league, More > Mock draft (a practice draft against the computer).
4. Start a league: Leagues > Start a league, name it, then share the code. You can add teams and start the draft from the league's Draft tab.

Chat (Draft tab > Chat) is only between members of the same league. Messages with slurs or abusive words are blocked. Tap any message to Report it (it is removed for everyone right away and kept for our review), Hide that person's messages, or Delete your own message (the organizer can delete any).

Account > Delete account deletes the account right away. Team logos are plain color badges. Player stats come from public sports data. Not affiliated with the NFL.`;

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  let v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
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
      description: DESCRIPTION, keywords: KEYWORDS, promotionalText: PROMO, supportUrl: 'https://weltzcraft.com/support/hood-league/', marketingUrl: 'https://hood-league.com/playoffs',
    } } } });
    return `description ${DESCRIPTION.length} chars, keywords ${KEYWORDS.length}`;
  });
  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data.find((x) => (x.attributes.appStoreState || x.attributes.state) !== 'READY_FOR_DISTRIBUTION');
  await step('subtitle + privacy link', async () => {
    const loc = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    await api(`/v1/appInfoLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { subtitle: SUBTITLE, privacyPolicyUrl: 'https://hood-league.com/privacy.html' } } } });
    return SUBTITLE;
  });
  await step('category', async () => {
    await api(`/v1/appInfos/${info.id}`, { method: 'PATCH', body: { data: { type: 'appInfos', id: info.id, relationships: { primaryCategory: one('appCategories', 'SPORTS'), secondaryCategory: one('appCategories', 'ENTERTAINMENT') } } } });
    return 'Sports, secondary Entertainment';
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
