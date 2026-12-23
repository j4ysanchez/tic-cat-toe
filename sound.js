// Meows, barks and jingles synthesized with the Web Audio API.
window.Sound = (function () {
  let ctx = null;
  let muted = false;

  function audio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = ctx || new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One note that slides through the given pitches.
  function tone({ type, pitches, start = 0, length, volume = 0.2, filter }) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + start;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(pitches[0], t);
    pitches.slice(1).forEach((pitch, i) => {
      osc.frequency.exponentialRampToValueAtTime(pitch, t + (length * (i + 1)) / (pitches.length - 1));
    });

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.04, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);

    if (filter) {
      const low = ac.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = filter;
      osc.connect(low).connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  // A bark is a short, rough burst: a fast pitch jump and fall, mixed with breath
  // noise, shaped by two resonances like a dog's mouth.
  function bark(start, pitch) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + start;
    const length = 0.18;

    const voice = ac.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(pitch, t);
    voice.frequency.exponentialRampToValueAtTime(pitch * 2.1, t + 0.035);
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.75, t + length);

    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const breath = ac.createBufferSource();
    breath.buffer = buffer;
    const breathLevel = ac.createGain();
    breathLevel.gain.value = 0.6;
    breath.connect(breathLevel);

    const envelope = ac.createGain();
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(0.8, t + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.3, t + 0.09);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + length);

    [[550, 3], [1300, 4]].forEach(([frequency, q]) => {
      const mouth = ac.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = frequency;
      mouth.Q.value = q;
      voice.connect(mouth);
      breathLevel.connect(mouth);
      mouth.connect(envelope);
    });
    envelope.connect(ac.destination);

    voice.start(t);
    breath.start(t);
    voice.stop(t + length);
  }

  const sounds = {
    cat() {
      tone({ type: 'sawtooth', pitches: [520, 860, 780, 480], length: 0.45, filter: 2200 });
    },
    dog() {
      bark(0, 230);
      bark(0.24, 210); // "woof woof"
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) =>
        tone({ type: 'triangle', pitches: [f, f], start: 0.45 + i * 0.13, length: 0.25 }));
    },
    draw() {
      [392, 330, 262].forEach((f, i) =>
        tone({ type: 'triangle', pitches: [f, f], start: 0.45 + i * 0.18, length: 0.25 }));
    },
  };

  return {
    play(name) { if (!muted) sounds[name](); },
    setMuted(value) { muted = value; },
  };
})();
