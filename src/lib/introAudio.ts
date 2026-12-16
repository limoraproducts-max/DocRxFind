/**
 * Native hardware-decoded Healthcare Brand Sonic Logo for Doctors Khoj.
 * Plays a pre-rendered, 100% copyright-free studio stereo WAV file
 * (`/audio/doctors-khoj-intro.wav`: warm stethoscope heartbeat "lub-dub"
 * flowing into a soothing F-Major-9 medical wellness chime & breathing pad).
 *
 * Using a singleton HTMLAudioElement ensures playback runs entirely on the
 * device's native media/audio pipeline with zero main-thread JS synthesis,
 * completely eliminating stuttering or chopping during Android app boot.
 */

const INTRO_AUDIO_URL = '/audio/doctors-khoj-intro.wav';

let sharedAudio: HTMLAudioElement | null = null;
let fadeIntervalId: number | null = null;

function clearFadeTimer(): void {
  if (fadeIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(fadeIntervalId);
    fadeIntervalId = null;
  }
}

function getAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  if (!sharedAudio) {
    const el = new Audio(INTRO_AUDIO_URL);
    el.preload = 'auto';
    el.loop = false;
    el.volume = 0.9;
    sharedAudio = el;
  }
  return sharedAudio;
}

/**
 * Starts the healthcare intro sonic logo.
 * If already smoothly playing, does NOT restart or interrupt it.
 */
export async function playIntroMelody(forceRestart = false): Promise<'playing' | 'blocked'> {
  const audio = getAudioElement();
  if (!audio) return 'blocked';

  clearFadeTimer();

  if (!forceRestart && !audio.paused && !audio.ended && audio.currentTime > 0) {
    return 'playing';
  }

  try {
    audio.volume = 0.9;
    audio.currentTime = 0;
    await audio.play();
    return 'playing';
  } catch {
    // Browser autoplay policy blocked playback until a user tap
    return 'blocked';
  }
}

/**
 * Smoothly fades out and stops the intro audio without clicks or abrupt cuts.
 */
export function stopIntroMelody(): void {
  const audio = sharedAudio;
  if (!audio) return;

  clearFadeTimer();

  if (audio.paused || audio.ended) {
    return;
  }

  if (typeof window === 'undefined') {
    audio.pause();
    audio.currentTime = 0;
    return;
  }

  const startVol = audio.volume;
  let step = 0;
  const totalSteps = 6; // ~90ms silky fade-out
  fadeIntervalId = window.setInterval(() => {
    step += 1;
    const nextVol = Math.max(0, startVol * (1 - step / totalSteps));
    audio.volume = nextVol;
    if (step >= totalSteps) {
      clearFadeTimer();
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0.9;
    }
  }, 15);
}
