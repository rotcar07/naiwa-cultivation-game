(() => {
  function disconnectVoice(voice, stopTime) {
    voice.carrier.onended = null;
    if (stopTime !== undefined) {
      for (const source of voice.sources) source.stop(stopTime);
    }
    for (const node of voice.nodes) node.disconnect();
  }

  class ChargeAudio {
    constructor() {
      this.context = null;
      this.voice = null;
      this.releasing = null;
      this.notes = new Set();
    }

    prepare() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;

      try {
        if (!this.context || this.context.state === 'closed') {
          this.context = new AudioContext();
        }
        if (this.context.state !== 'running') {
          // Call resume inside the gesture so the browser can unlock playback.
          // A later gesture can retry even when an earlier resume is pending.
          Promise.resolve(this.context.resume()).catch(() => {});
        }
        return this.context;
      } catch {
        return null;
      }
    }

    start() {
      if (this.voice) return;
      const context = this.prepare();
      if (!context) return;

      if (this.releasing) {
        disconnectVoice(this.releasing, this.releasing.context.currentTime);
        this.releasing = null;
      }

      const carrier = context.createOscillator();
      const overtone = context.createOscillator();
      const flutter = context.createOscillator();
      const overtoneLevel = context.createGain();
      const wobble = context.createGain();
      const tremolo = context.createGain();
      const tone = context.createBiquadFilter();
      const pulse = context.createGain();
      const volume = context.createGain();

      carrier.type = 'triangle';
      carrier.frequency.value = 330;
      overtone.frequency.value = 620;
      overtoneLevel.gain.value = 0.17;
      flutter.frequency.value = 10;
      wobble.gain.value = 17;
      tremolo.gain.value = 0.16;
      tone.type = 'lowpass';
      tone.frequency.value = 1210;
      tone.Q.value = 0.65;
      pulse.gain.value = 0.84;
      volume.gain.value = 0;

      carrier.connect(tone);
      overtone.connect(overtoneLevel);
      overtoneLevel.connect(tone);
      flutter.connect(wobble);
      flutter.connect(tremolo);
      wobble.connect(carrier.frequency);
      wobble.connect(overtone.frequency);
      tremolo.connect(pulse.gain);
      tone.connect(pulse);
      pulse.connect(volume);
      volume.connect(context.destination);

      const sources = [carrier, overtone, flutter];
      this.voice = {
        context, carrier, overtone, flutter, wobble, volume, sources, charge: -1,
        nodes: [...sources, overtoneLevel, wobble, tremolo, tone, pulse, volume],
      };
      const time = context.currentTime;
      for (const source of sources) source.start(time);
      this.setCharge(0);
    }

    setCharge(percent) {
      const voice = this.voice;
      if (!voice || !Number.isFinite(percent)) return;
      const charge = Math.min(100, Math.max(0, percent)) / 100;
      if (charge === voice.charge) return;
      voice.charge = charge;

      const time = voice.context.currentTime;
      const squeeze = Math.sin(Math.PI * charge);
      const pitch = 390 + 260 * charge ** 0.72 + 45 * squeeze;
      voice.carrier.frequency.setTargetAtTime(pitch, time, 0.031);
      voice.overtone.frequency.setTargetAtTime(pitch * 1.87, time, 0.031);
      voice.flutter.frequency.setTargetAtTime(10 + 6 * squeeze, time, 0.043);
      voice.wobble.gain.setTargetAtTime(17 - 11 * charge, time, 0.043);
      // Soften the sustained note once the squeeze reaches its limit.
      voice.volume.gain.setTargetAtTime(0.031 + 0.064 * squeeze - 0.015 * charge, time, 0.03);
    }

    landing(quality, streak) {
      const context = this.context;
      if (!context || context.state !== 'running') return;
      const ping = (from, to, delay, duration, level) => {
        const source = context.createOscillator();
        const envelope = context.createGain();
        const at = context.currentTime + delay;
        const end = at + duration;
        source.frequency.setValueAtTime(from, at);
        source.frequency.exponentialRampToValueAtTime(to, at + duration * .48);
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(level, at + .008);
        envelope.gain.exponentialRampToValueAtTime(.0001, end);
        source.connect(envelope);
        envelope.connect(context.destination);
        const note = { source, envelope };
        this.notes.add(note);
        source.onended = () => {
          source.disconnect();
          envelope.disconnect();
          this.notes.delete(note);
        };
        source.start(at);
        source.stop(end + .01);
      };
      if (quality === 'miss') {
        ping(290, 95, 0, .17, .067);
        ping(185, 84, .085, .16, .042);
      } else if (quality === 'edge') {
        ping(520, 392, 0, .18, .048);
      } else {
        // A rising pentatonic pair follows the current run of centre landings.
        const scale = [523.25, 587.33, 659.25, 783.99, 880];
        const root = scale[Math.min(Math.max((streak || 1) - 1, 0), scale.length - 1)];
        ping(root * .93, root, 0, .22, .051);
        ping(root * 1.5, root * 1.5, .08, .24, .027);
      }
    }

    stop() {
      for (const { source, envelope } of this.notes) {
        const time = this.context.currentTime;
        envelope.gain.cancelScheduledValues(time);
        envelope.gain.setTargetAtTime(0, time, .004);
        source.stop(time + .025);
      }
      this.notes.clear();
      const voice = this.voice;
      if (!voice) return;
      this.voice = null;
      const { context, carrier, volume, sources } = voice;
      const time = context.currentTime;

      if (context.state !== 'running') {
        // A future resume must not let a canceled squeeze become audible.
        disconnectVoice(voice, time);
        return;
      }

      if (typeof volume.gain.cancelAndHoldAtTime === 'function') {
        volume.gain.cancelAndHoldAtTime(time);
      } else {
        const currentGain = volume.gain.value;
        volume.gain.cancelScheduledValues(time);
        volume.gain.setValueAtTime(currentGain, time);
      }
      volume.gain.setTargetAtTime(0, time, 0.008);
      this.releasing = voice;
      carrier.onended = () => {
        disconnectVoice(voice);
        if (this.releasing === voice) this.releasing = null;
      };
      for (const source of sources) source.stop(time + 0.05);
    }
  }

  window.ChargeAudio = ChargeAudio;
})();
