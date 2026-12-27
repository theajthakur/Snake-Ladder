/** Game sounds. Import this only from the game screens: menus, articles and buttons stay silent. */
const SOUND_FILES = {
  ladder: '/effects/ladder-climb.mp3',
  firstSix: '/effects/marker-enabled.mp3',
  step: '/effects/moving-marker.mp3',
  snake: '/effects/snake-bite.mp3',
  win: '/effects/winner.mp3',
  diceRoll: '/effects/rolling-dice.mp3',
} as const;

type SoundName = keyof typeof SOUND_FILES;

class SoundManager {
  private sounds: Partial<Record<SoundName, HTMLAudioElement>> = {};
  private muted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      // Load mute settings from localStorage
      try {
        const storedMute = localStorage.getItem('game_sound_muted');
        if (storedMute !== null) {
          this.muted = storedMute === 'true';
        }
      } catch (e) {
        console.error('Failed to access localStorage for sound settings:', e);
      }
    }
  }

  /** Creates the audio element the first time a sound is needed. */
  private get(soundName: SoundName): HTMLAudioElement | undefined {
    if (typeof window === 'undefined') return undefined;
    return (this.sounds[soundName] ??= new Audio(SOUND_FILES[soundName]));
  }

  /** Downloads every sound ahead of time. Call this on game screens only. */
  public preload() {
    (Object.keys(SOUND_FILES) as SoundName[]).forEach((soundName) => this.get(soundName)?.load());
  }

  public play(soundName: Exclude<SoundName, 'diceRoll'>) {
    if (this.muted) return;
    const audio = this.get(soundName);
    if (audio) {
      try {
        // Reset playhead to allow rapid successive plays (crucial for stepping)
        audio.currentTime = 0;
        audio.play().catch(err => {
          // Play might be blocked by browser autoplay policy until user interacts
          console.warn(`Failed to play sound: ${soundName}`, err);
        });
      } catch (e) {
        console.error(`Error playing sound: ${soundName}`, e);
      }
    }
  }

  public playDiceRoll() {
    if (this.muted) return;
    const audio = this.get('diceRoll');
    if (audio) {
      try {
        audio.loop = true;
        audio.currentTime = 0;
        audio.play().catch(err => {
          console.warn('Failed to play dice roll loop sound:', err);
        });
      } catch (e) {
        console.error('Error playing dice roll loop sound:', e);
      }
    }
  }

  public stopDiceRoll() {
    const audio = this.sounds.diceRoll;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (e) {
        console.error('Error stopping dice roll loop sound:', e);
      }
    }
  }

  public setMute(mute: boolean) {
    this.muted = mute;
    if (mute) this.stopDiceRoll();
    try {
      localStorage.setItem('game_sound_muted', String(mute));
    } catch (e) {
      console.error('Failed to save sound settings to localStorage:', e);
    }
  }

  public isMuted() {
    return this.muted;
  }
}

export const soundManager = new SoundManager();
