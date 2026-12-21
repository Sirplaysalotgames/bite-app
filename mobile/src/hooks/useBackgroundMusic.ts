import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

const STORAGE_KEY_MUTED = 'bite_music_muted';
const THEME_SOURCE = require('../../assets/audio/bite_theme.mp3');

export function useBackgroundMusic() {
  const player = useAudioPlayer(THEME_SOURCE);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);

  // Load saved mute preference
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY_MUTED);
        if (saved === 'true') setMuted(true);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Configure looping gothic background soundtrack
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});

    player.loop = true;
    player.volume = 0.36;
  }, [player]);

  // Play / pause synced with mute preference & app foreground state
  useEffect(() => {
    if (!ready) return;

    const applyPlayback = (active: boolean) => {
      try {
        if (muted || !active) {
          player.pause();
        } else {
          player.play();
        }
      } catch {
        // Ignore transient audio interruption errors
      }
    };

    applyPlayback(AppState.currentState === 'active');

    const sub = AppState.addEventListener('change', (nextState) => {
      applyPlayback(nextState === 'active');
    });

    return () => {
      sub.remove();
    };
  }, [muted, player, ready]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      AsyncStorage.setItem(STORAGE_KEY_MUTED, String(next)).catch(() => {});
      return next;
    });
  }, []);

  return { muted, toggleMute };
}
