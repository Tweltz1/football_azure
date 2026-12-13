import { Directory, File, Paths } from 'expo-file-system';

/**
 * Test builds only (EXPO_PUBLIC_E2E=1, made by .github/workflows/totetrack-e2e.yml): the iPhone simulator run
 * saves label PDFs where the test machine can read them instead of opening the share sheet. App Store builds
 * never set it.
 */
export const E2E = process.env.EXPO_PUBLIC_E2E === '1';

/** Documents/e2e, which the test machine reads after the run. */
export function e2eDir(): Directory {
  const dir = new Directory(Paths.document, 'e2e');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** Copies a file the app made (a label PDF) into Documents/e2e under `name`. */
export function keepForTest(uri: string, name: string) {
  const out = new File(e2eDir(), name);
  if (out.exists) out.delete();
  new File(uri).copy(out);
}
