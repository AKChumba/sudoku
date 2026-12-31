import Constants, { ExecutionEnvironment } from 'expo-constants';
import type * as GoogleAds from 'react-native-google-mobile-ads';

/**
 * Expo Go does not contain the AdMob native code and crashes if the library is
 * even imported, so it is loaded only in real builds. `null` means "no ads".
 */
export const sdk: typeof GoogleAds | null =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient
    ? null
    : require('react-native-google-mobile-ads');
