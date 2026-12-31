import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import { getState } from '../state/store';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  note: require('../../assets/sounds/note.wav'),
  error: require('../../assets/sounds/error.wav'),
  win: require('../../assets/sounds/win.wav'),
};

export type Cue = keyof typeof SOURCES;

const players: Partial<Record<Cue, AudioPlayer>> = {};

// Short effects must never pause the player's own music or podcast.
setAudioModeAsync({ interruptionMode: 'mixWithOthers' }).catch(() => {});

export function feedback(cue: Cue) {
  const { sound, vibration } = getState().settings;
  if (vibration) {
    const run =
      cue === 'error'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
        : cue === 'win'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.selectionAsync();
    run.catch(() => {});
  }
  if (sound) {
    try {
      const player = (players[cue] ??= createAudioPlayer(SOURCES[cue]));
      player.seekTo(0).catch(() => {});
      player.play();
    } catch (e) {
      console.warn('Sound unavailable', e);
    }
  }
}
