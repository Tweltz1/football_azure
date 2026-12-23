// Read-only deep look at the 3 Hood apps' first versions waiting for App Review:
// every listing item that could hold up a first version (content rights, category, privacy URL,
// age rating, availability, price, screenshots, encryption, IAPs/subscriptions, submission items).
const { api } = require('./asc');
const safe = (p) => api(p).catch((e) => ({ err: e.message.slice(0, 300), data: [] }));
const IDS = { '6826935314': 'Hood Protocol', '6823646596': 'Hood League FF', '6830993432': 'Weltzcraft Games' };
const short = (o) => JSON.stringify(o, (k, v) => (v === null || v === undefined || v === '' ? undefined : v));
(async () => {
  for (const [id, label] of Object.entries(IDS)) {
    console.log(`\n=== ${label} (${id})`);
    const app = await safe(`/v1/apps/${id}`);
    const aa = app.data?.attributes || {};
    console.log(`APP name=${aa.name} contentRights=${aa.contentRightsDeclaration} locale=${aa.primaryLocale} streamlined=${aa.isOrEverWasMadeForKids}`);
    const infos = (await safe(`/v1/apps/${id}/appInfos?include=primaryCategory,secondaryCategory`)).data;
    for (const i of infos) {
      const ia = i.attributes;
      console.log(`APPINFO state=${ia.state || ia.appStoreState} age=${ia.appStoreAgeRating} kids=${ia.kidsAgeBand} cat=${i.relationships?.primaryCategory?.data?.id} cat2=${i.relationships?.secondaryCategory?.data?.id}`);
      const locs = (await safe(`/v1/appInfos/${i.id}/appInfoLocalizations`)).data;
      for (const l of locs) console.log(`  INFOLOC ${l.attributes.locale} name=${l.attributes.name} subtitle=${l.attributes.subtitle} privacyUrl=${l.attributes.privacyPolicyUrl || 'MISSING'} privacyChoices=${l.attributes.privacyChoicesUrl || '-'}`);
      const ar = await safe(`/v1/appInfos/${i.id}/ageRatingDeclaration`);
      console.log(`  AGE ${short(ar.data?.attributes || ar.err)}`);
    }
    const vs = (await safe(`/v1/apps/${id}/appStoreVersions?limit=5`)).data;
    for (const v of vs) {
      const va = v.attributes;
      console.log(`VERSION ${va.versionString} ${va.appStoreState} created=${va.createdDate} copyright=${va.copyright} release=${va.releaseType} downloadable=${va.downloadable}`);
      if (!['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(va.appStoreState)) continue;
      const b = (await safe(`/v1/appStoreVersions/${v.id}/build?include=appEncryptionDeclaration`)).data;
      if (b?.attributes) console.log(`  BUILD ${short(b.attributes)}`);
      const sub = await safe(`/v1/appStoreVersions/${v.id}/appStoreVersionSubmission`);
      console.log(`  OLD-SUBMISSION ${sub.data?.id ? 'present' : (sub.err || 'none')}`);
      const ph = await safe(`/v1/appStoreVersions/${v.id}/appStoreVersionPhasedRelease`);
      console.log(`  PHASED ${ph.data?.attributes ? short(ph.data.attributes) : 'none'}`);
      const rd = await safe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`);
      if (rd.data?.attributes) { const r = rd.data.attributes; console.log(`  REVIEW contactName=${r.contactFirstName ? 'set' : 'MISSING'} email=${r.contactEmail ? 'set' : 'MISSING'} demoReq=${r.demoAccountRequired} notes=${(r.notes || '').replace(/\s+/g, ' ').slice(0, 900)}`);
        const att = await safe(`/v1/appStoreReviewDetails/${rd.data.id}/appStoreReviewAttachments`);
        console.log(`  REVIEW-ATTACHMENTS ${(att.data || []).map((x) => `${x.attributes.fileName}:${x.attributes.assetDeliveryState?.state}`).join(' ') || 'none'}`);
      }
      const locs = (await safe(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data;
      for (const l of locs) {
        const la = l.attributes;
        console.log(`  VERLOC ${la.locale} descLen=${(la.description || '').length} keywords=${la.keywords} support=${la.supportUrl || 'MISSING'} marketing=${la.marketingUrl || '-'} promo=${(la.promotionalText || '').length}`);
        const sets = (await safe(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets?include=appScreenshots`)).data;
        for (const s of sets) {
          const shots = await safe(`/v1/appScreenshotSets/${s.id}/appScreenshots`);
          const states = (shots.data || []).map((x) => x.attributes.assetDeliveryState?.state);
          console.log(`    SHOTS ${s.attributes.screenshotDisplayType} n=${states.length} ${[...new Set(states)].join(',')}`);
        }
        const prev = (await safe(`/v1/appStoreVersionLocalizations/${l.id}/appPreviewSets`)).data;
        if (prev.length) console.log(`    PREVIEWSETS ${prev.length}`);
      }
    }
    const subs = (await safe(`/v1/reviewSubmissions?filter[app]=${id}&limit=10`)).data;
    for (const s of subs) {
      console.log(`SUB ${s.attributes.state} platform=${s.attributes.platform} submitted=${s.attributes.submittedDate || '-'}`);
      if (s.attributes.state === 'COMPLETE') continue;
      const items = await safe(`/v1/reviewSubmissions/${s.id}/items`);
      for (const it of items.data) console.log(`  ITEM ${it.attributes.state} ${Object.keys(it.relationships || {}).filter((k) => it.relationships[k].data).join(',')} ${short(it.attributes)}`);
      if (items.err) console.log('  ITEMS ERR', items.err);
    }
    const av = await safe(`/v1/apps/${id}/appAvailabilityV2`);
    if (av.data?.id) {
      const terr = await safe(`/v2/appAvailabilities/${av.data.id}/territoryAvailabilities?limit=200`);
      const t = terr.data || [];
      const on = t.filter((x) => x.attributes.available).length;
      const notes = [...new Set(t.map((x) => x.attributes.contentStatuses?.join('|')).filter(Boolean))];
      console.log(`AVAILABILITY newTerritories=${av.data.attributes?.availableInNewTerritories} on=${on}/${t.length} statuses=${notes.join(' ; ')}`);
    } else console.log(`AVAILABILITY ${av.err || 'none'}`);
    const price = await safe(`/v1/apps/${id}/appPriceSchedule?include=baseTerritory`);
    console.log(`PRICE schedule=${price.data?.id ? 'set' : (price.err || 'none')} base=${price.data?.relationships?.baseTerritory?.data?.id || '-'}`);
    const enc = await safe(`/v1/apps/${id}/appEncryptionDeclarations?limit=5`);
    for (const e of enc.data || []) console.log(`ENCRYPTION ${e.attributes.appEncryptionDeclarationState} exempt=${e.attributes.exempt}`);
    const iaps = await safe(`/v1/apps/${id}/inAppPurchasesV2?limit=50`);
    for (const p of iaps.data || []) console.log(`IAP ${p.attributes.productId} ${p.attributes.state} type=${p.attributes.inAppPurchaseType}`);
    if (iaps.err) console.log('IAP ERR', iaps.err);
    const groups = await safe(`/v1/apps/${id}/subscriptionGroups?include=subscriptions&limit=20`);
    for (const g of groups.data || []) console.log(`SUBGROUP ${g.attributes.referenceName}`);
    for (const s of (groups.included || [])) console.log(`SUBSCRIPTION ${s.attributes.productId} ${s.attributes.state}`);
    const gc = await safe(`/v1/apps/${id}/gameCenterDetail`);
    console.log(`GAMECENTER ${gc.data?.id ? short(gc.data.attributes) : 'none'}`);
    const eula = await safe(`/v1/apps/${id}/endUserLicenseAgreement`);
    console.log(`EULA ${eula.data?.id ? 'custom' : 'standard'}`);
  }
  const agr = await safe('/v1/apps?limit=1');
  console.log(`\nAPI ok=${!agr.err}`);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
