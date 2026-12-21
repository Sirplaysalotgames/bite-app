import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';

const BELL_TOLL_SOURCE = require('../../assets/audio/bell_toll.wav');
const CARD_FLICK_SOURCE = require('../../assets/audio/card_flick.wav');

let bellPlayer: AudioPlayer | null = null;
let flickPlayer: AudioPlayer | null = null;

function getBellPlayer(): AudioPlayer | null {
  if (bellPlayer) return bellPlayer;
  try {
    bellPlayer = createAudioPlayer(BELL_TOLL_SOURCE);
    bellPlayer.loop = false;
    bellPlayer.volume = 0.88;
  } catch {
    bellPlayer = null;
  }
  return bellPlayer;
}

function getFlickPlayer(): AudioPlayer | null {
  if (flickPlayer) return flickPlayer;
  try {
    flickPlayer = createAudioPlayer(CARD_FLICK_SOURCE);
    flickPlayer.loop = false;
    flickPlayer.volume = 0.72;
  } catch {
    flickPlayer = null;
  }
  return flickPlayer;
}

export function preloadSfx(): void {
  getBellPlayer();
  getFlickPlayer();
}

export function playBellToll(): void {
  const player = getBellPlayer();
  if (!player) return;
  try {
    Promise.resolve(player.seekTo(0))
      .then(() => {
        player.play();
      })
      .catch(() => {
        try {
          player.play();
        } catch {
          // Ignore transient audio playback error
        }
      });
  } catch {
    // Ignore transient audio playback error
  }
}

export function playCardFlick(): void {
  const player = getFlickPlayer();
  if (!player) return;
  try {
    Promise.resolve(player.seekTo(0))
      .then(() => {
        player.play();
      })
      .catch(() => {
        try {
          player.play();
        } catch {
          // Ignore transient audio playback error
        }
      });
  } catch {
    // Ignore transient audio playback error
  }
}
