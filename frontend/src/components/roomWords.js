// Draft room wording. The website keeps its original beer jokes; the iPhone app (App Store review) says
// "snack" instead, so nothing in the app reads as alcohol. Same buttons and rules either way.
import { inApp } from '../native/authSession';

export const roomWords = () => (inApp()
  ? { item: 'Snack', Item: 'Snack', duty: 'snack duty', Duty: 'Snack Duty', request: 'Request Snack', assign: 'Snack Runner', wants: 'wants a snack!' }
  : { item: 'beer', Item: 'Beer', duty: 'beer duty', Duty: 'Beer Duty', request: 'Request Beer', assign: 'Beer B!tch', wants: 'wants a beer!' });
