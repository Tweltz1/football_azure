import { requireOptionalNativeModule } from 'expo';

/** One line of text found in a photo. Box values are 0..1 of the photo, origin at the top left. */
export type TextLine = { text: string; x: number; y: number; width: number; height: number };

/** An Apple Vision image label: best confidence (0..1) over the photo and its tiles, and how many tiles had it. */
export type VisionLabel = { label: string; conf: number; tiles: number };
export type FoodScan = { labels: VisionLabel[]; text: string[] };

type RecipeReaderModule = {
  recognizeText(uri: string): Promise<TextLine[]>;
  findFood?(uri: string): Promise<FoodScan>;
};

// Missing in Expo Go and on web; photo reading then says it needs the App Store build.
const native = requireOptionalNativeModule<RecipeReaderModule>('RecipeReader');

export const photoReadingAvailable = native != null;

export function recognizeText(uri: string): Promise<TextLine[]> {
  if (!native) return Promise.reject(new Error('Reading photos needs the iPhone app from TestFlight.'));
  return native.recognizeText(uri);
}

/** Apple Vision image labels + label text for a fridge or pantry photo (all on the phone). */
export function findFood(uri: string): Promise<FoodScan> {
  if (!native?.findFood) return Promise.reject(new Error('Reading photos needs the iPhone app from TestFlight.'));
  return native.findFood(uri);
}
