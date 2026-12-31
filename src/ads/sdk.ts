import { TurboModuleRegistry } from 'react-native';
import type * as GoogleAds from 'react-native-google-mobile-ads';

/**
 * Expo Go does not contain the AdMob native code and crashes if the library is
 * even imported, so it is loaded only when the native module is in the binary.
 * `null` means "no ads".
 */
export const sdk: typeof GoogleAds | null = TurboModuleRegistry.get('RNGoogleMobileAdsModule')
  ? require('react-native-google-mobile-ads')
  : null;
