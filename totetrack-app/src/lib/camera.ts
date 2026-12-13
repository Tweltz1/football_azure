import { Alert } from 'react-native';
import { ToteNative } from '../../modules/tote-native';

/**
 * False when this iPhone has no usable camera (turned off in Screen Time, or a
 * simulator). Opening the camera then crashes the app inside iOS, so check first.
 */
export function cameraReady(): boolean {
  return ToteNative?.cameraAvailable?.() !== false;
}

export function noCameraAlert() {
  Alert.alert('Camera not available', 'This iPhone can’t open the camera right now (it may be turned off in Screen Time). Choose a photo from your library instead.');
}
