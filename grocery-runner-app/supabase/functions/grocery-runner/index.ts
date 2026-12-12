// Supabase Edge Function (Deno) behind Grocery Runner. Keeps every secret off the phone.
//
//   GET  ?action=kroger-stores&zip=50309
//   GET  ?action=kroger-products&term=milk&locationId=01400943
//   GET  ?action=walmart-stores&zip=50309
//   GET  ?action=nearby&lat=41.6&lon=-93.6       official Kroger/Walmart stores near a point, for the map
//   POST {action:"coverage", stores:[keys]}     items with shared aisles per store
//   GET  ?action=status                          which lookups are switched on
//   POST {action:"aisles", store, items:[...], depts:2}   shared shopper aisles for a list
//        (depts:2 = the app knows the 1.1 non-food departments; older apps never get them, see forApp)
//   POST {action:"vote", store, item, device, aisle | department}
//   POST {action:"store-aisles", store}          every item's shared aisle at one store (layout learning)
//   POST {action:"kroger-stock", locationId, items:[...]}           stock + price per item at one Kroger store
//   POST {action:"departments", items:[...]}     shoppers' department per item (any store), when 2+ agree
//   POST {action:"department-vote", item, device, department}   a shopper's department fix
//   POST {action:"deals", store, items:[...]}    this week's deals (and out-of-stock marks) from a partner store that match the list
//   POST {action:"instacart", items:[{name, amount?}]}   an Instacart shopping list link for the list
//   POST {action:"store-info", store}            a partner store's notice and every deal this week
//
// Partner stores (store-portal function) send their own aisle list, which "aisles" and "store-aisles"
// return ahead of shopper votes, marked {official: true}.
//
// Deployed by .github/workflows/grocery-runner-app.yml.
import { sharedAisles, storeAisles, voteAisle } from './aisles.ts';
import { sharedDepartments, voteDepartment } from './departments.ts';
import { instacartLink, instacartReady } from './instacart.ts';
import { krogerProducts, krogerReady, krogerStock, krogerStores } from './kroger.ts';
import { coverage, officialStoresNear } from './nearby.ts';
import { listDeals, storeInfo } from './partners.ts';
import { forApp } from './votes.ts';
import { walmartReady, walmartStores } from './walmart.ts';
import { clientIp, HOUR, MINUTE, take, tooMany } from './rateLimit.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const zipOk = (zip: string | null): zip is string => !!zip && /^\d{5}$/.test(zip);


// CORS: browsers may only read answers on our own sites, the iPhone app shells (capacitor://localhost) and local
// development. Calls without an Origin header (iPhone apps, servers, webhooks) are not affected. Sign-in is by
// bearer token, never cookies, so this is defence in depth.
const CORS_SITES = /^https:\/\/(www\.)?(hood-league\.com|weltzcraft\.com|talkshops\.app)$|^https:\/\/([a-z0-9-]+\.)?(hood-league|weltzcraft|talkshops)\.pages\.dev$|^(capacitor|ionic):\/\/localhost$|^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const corsOrigin = (origin: string | null) => (!origin ? '*' : CORS_SITES.test(origin) ? origin : 'https://weltzcraft.com');
function withCors(req: Request, res: Response): Response {
  const origin = corsOrigin(req.headers.get('Origin'));
  try {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.append('Vary', 'Origin');
    return res;
  } catch {
    const headers = new Headers(res.headers);
    headers.set('Access-Control-Allow-Origin', origin);
    headers.append('Vary', 'Origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  // A shopper's app makes a handful of calls per list; these only stop scripts.
  const ip = clientIp(req);
  const wait = take('all:' + ip, 300, MINUTE);
  if (wait) return tooMany(wait, cors);
  try {
    if (req.method === 'POST') {
      const body = await req.json();
      const action = typeof body?.action === 'string' ? body.action : '';
      // Aisle and department votes: a real shopper checks off maybe 100 items a trip.
      if (action === 'vote' || action === 'department-vote') {
        const w = take('vote:' + ip, 300, HOUR);
        if (w) return tooMany(w, cors, 'Thanks, we have plenty of your answers for now.');
      }
      // Kroger and Instacart have their own daily quotas we share with every shopper.
      if (action === 'kroger-stock' || action === 'instacart') {
        const w = take('partner:' + ip, 30, MINUTE);
        if (w) return tooMany(w, cors);
      }
      if (body.action === 'aisles') return json(forApp(await sharedAisles(body.store, body.items), body.depts));
      if (body.action === 'vote') return json(await voteAisle(body));
      if (body.action === 'store-aisles') return json(await storeAisles(body.store));
      if (body.action === 'departments') return json(forApp(await sharedDepartments(body.items), body.depts));
      if (body.action === 'department-vote') return json(await voteDepartment(body));
      if (body.action === 'coverage') return json(await coverage(body.stores));
      if (body.action === 'deals') return json(await listDeals(body.store, body.items));
      if (body.action === 'store-info') return json(await storeInfo(body.store));
      if (body.action === 'instacart') return json(await instacartLink(body.items));
      if (body.action === 'kroger-stock') return json(await krogerStock(body.locationId, body.items));
      return json({ error: 'Unknown action.' }, 400);
    }

    const q = new URL(req.url).searchParams;
    const zip = q.get('zip');
    // Store searches are a few per session; product look-ups are one per list item, all at once.
    const getAction = q.get('action') ?? '';
    if (getAction === 'kroger-products' || /^(kroger|walmart)-stores$/.test(getAction)) {
      const w = getAction === 'kroger-products' ? take('products:' + ip, 200, MINUTE) : take('stores:' + ip, 30, MINUTE);
      if (w) return tooMany(w, cors);
    }
    switch (q.get('action')) {
      case 'status':
        return json({ kroger: krogerReady(), walmart: walmartReady(), instacart: instacartReady(), shared: true, partners: true });
      case 'kroger-stores':
        if (!zipOk(zip)) return json({ error: 'Enter a 5-digit ZIP code.' }, 400);
        return json(await krogerStores(zip));
      case 'kroger-products': {
        const term = (q.get('term') ?? '').trim();
        const locationId = q.get('locationId') ?? '';
        if (term.length < 2 || !locationId) return json({ error: 'term and locationId are required.' }, 400);
        return json(await krogerProducts(term, locationId));
      }
      case 'nearby': {
        const lat = Number(q.get('lat'));
        const lon = Number(q.get('lon'));
        if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return json({ error: 'lat and lon are required.' }, 400);
        return json(await officialStoresNear(lat, lon));
      }
      case 'walmart-stores':
        if (!zipOk(zip)) return json({ error: 'Enter a 5-digit ZIP code.' }, 400);
        return json(await walmartStores(zip));
      default:
        return json({ error: 'Unknown action.' }, 400);
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}

Deno.serve(async (req) => withCors(req, await handleRequest(req)));
