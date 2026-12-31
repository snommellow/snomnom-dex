// Reads a Pokédex entry aloud: a Pokédex beep, then the clearest voice the device has. Devices come
// with different voices, so it sounds a little different on each one.

// Best first: downloaded and online voices sound the most natural, then each system's better built-in ones.
const VOICES = [
  /premium/i, /natural/i, /enhanced/i, /^Google UK English Male/, /^Google US English/,
  /^Daniel/, /^Samantha/, /^Microsoft (Guy|Mark|David)/,
];

function pickVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((v) => v.lang.replace("_", "-").startsWith("en"));
  for (const name of VOICES) {
    const match = english.find((v) => name.test(v.name));
    if (match) return match;
  }
  return english.find((v) => v.default) ?? english[0];
}

// Browsers load their voices late; asking early means they are there by the first press.
export function warmUpVoices() {
  window.speechSynthesis?.getVoices();
}

const BEEP_MS = 420;

function beep(): AudioContext | undefined {
  try {
    const audio = new AudioContext();
    [[1320, 0], [1760, 0.13]].forEach(([pitch, at]) => {
      const tone = audio.createOscillator(), volume = audio.createGain();
      const start = audio.currentTime + at;
      tone.type = "square";
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.05, start);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.13);
    });
    return audio;
  } catch {
    return undefined;   // no sound output: just read
  }
}

// Returns a function that stops the reading.
export function readEntry(text: string, onEnd: () => void): () => void {
  const synth = window.speechSynthesis;
  synth.cancel();
  const audio = beep();
  // iPhones only allow speech that starts during the press itself, so open it with a silent line.
  synth.speak(new SpeechSynthesisUtterance(""));

  const line = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(synth.getVoices());
  if (voice) line.voice = voice;
  line.lang = voice?.lang ?? "en-US";
  line.pitch = 0.95;
  line.rate = 1;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    audio?.close().catch(() => {});
    onEnd();
  };
  line.onend = finish;
  line.onerror = finish;
  const timer = setTimeout(() => synth.speak(line), BEEP_MS);
  return () => {
    clearTimeout(timer);
    synth.cancel();
    finish();
  };
}
