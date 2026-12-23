import { DurableObject } from 'cloudflare:workers';
export class Room extends DurableObject { async fetch() { return new Response('ok'); } }
export class Fair extends DurableObject { async fetch() { return new Response('ok'); } }
export default { fetch() { return new Response('Midnight Again'); } };
