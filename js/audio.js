const AUDIO_FILES = Object.freeze({
  ambience: "ambience.wav",
  footstep: "footstep.wav",
  door: "door.wav",
  toy: "toy.wav",
  collect: "collect.wav",
});

export class AudioManager {
  constructor() {
    this.enabled = true;
    this.started = false;
    this.paused = false;
    this.ambiencePlaying = false;
    this.warnedAssets = new Set();
    this.activeEffects = new Set();
    this.lastPlayed = new Map();
    this.ambience = this.createAudio("ambience", true, 0.2);
    this.effects = new Map(
      Object.keys(AUDIO_FILES)
        .filter((name) => name !== "ambience")
        .map((name) => [name, this.createAudio(name, false, 1)]),
    );
  }

  createAudio(name, loop, volume) {
    if (typeof Audio !== "function") {
      this.warnUnavailable(name, new Error("Audio playback is not supported."));
      return null;
    }

    try {
      const source = new URL(`../assets/audio/${AUDIO_FILES[name]}`, import.meta.url);
      const audio = new Audio(source.href);
      audio.preload = "auto";
      audio.loop = loop;
      audio.volume = volume;
      audio.addEventListener("error", () => {
        if (audio.error && audio.error.code === 1) {
          return;
        }
        this.warnUnavailable(name, audio.error);
      });
      audio.load();
      return audio;
    } catch (error) {
      this.warnUnavailable(name, error);
      return null;
    }
  }

  start() {
    this.started = true;
    this.paused = false;
    if (
      this.enabled &&
      this.ambience &&
      !this.ambiencePlaying
    ) {
      this.ambiencePlaying = true;
      this.playAudio(
        this.ambience,
        "ambience",
        () => {
          this.ambiencePlaying = false;
        },
      );
    }
  }

  pause() {
    this.paused = true;
    this.ambiencePlaying = false;
    this.stopAudio();
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.ambiencePlaying = false;
      this.stopAudio();
    } else if (this.started && !this.paused) {
      this.start();
    }
    return !this.enabled;
  }

  playEffect(name, options = {}) {
    if (!this.enabled || !this.started || this.paused) {
      return;
    }

    const template = this.effects.get(name);
    if (!template) {
      this.warnUnavailable(name, new Error("Unknown sound effect."));
      return;
    }

    const now = Date.now() / 1000;
    const cooldown =
      name === "footstep"
        ? 0.18
        : name === "door"
          ? 0.45
          : name === "toy"
            ? 0.42
            : name === "collect"
              ? 0.25
              : 0.18;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < cooldown) {
      return;
    }
    this.lastPlayed.set(name, now);

    try {
      const effect = template.cloneNode();
      effect.preload = "auto";
      effect.volume = Math.max(0, Math.min(1, options.volume ?? 0.75));
      effect.playbackRate = Math.max(0.5, Math.min(1.5, options.rate ?? 1));
      const cleanupEffect = () => {
        this.activeEffects.delete(effect);
        effect.pause();
        effect.currentTime = 0;
        effect.removeAttribute("src");
      };
      effect.addEventListener(
        "error",
        () => {
          if (!effect.error || effect.error.code !== 1) {
            this.warnUnavailable(name, effect.error);
          }
          cleanupEffect();
        },
        { once: true },
      );
      effect.addEventListener("ended", cleanupEffect, { once: true });
      this.activeEffects.add(effect);
      this.playAudio(effect, name, cleanupEffect);
    } catch (error) {
      this.warnUnavailable(name, error);
    }
  }

  playAudio(audio, name, onFailure = null) {
    try {
      const playback = audio.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch((error) => {
          if (error.name !== "AbortError") {
            this.warnUnavailable(name, error);
          }
          onFailure?.();
        });
      }
    } catch (error) {
      this.warnUnavailable(name, error);
      onFailure?.();
    }
  }

  stopAudio() {
    if (this.ambience) {
      this.ambience.pause();
      this.ambience.currentTime = 0;
    }
    for (const effect of this.activeEffects) {
      effect.pause();
      effect.currentTime = 0;
      effect.removeAttribute("src");
    }
    this.activeEffects.clear();
  }

  destroy() {
    this.started = false;
    this.stopAudio();
    for (const audio of [this.ambience, ...this.effects.values()]) {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.removeAttribute("src");
      }
    }
  }

  warnUnavailable(name, error) {
    if (this.warnedAssets.has(name)) {
      return;
    }
    this.warnedAssets.add(name);
    console.warn(`Audio "${name}" is unavailable; the game will continue without it.`, error ?? "");
  }
}
