/** Thin wrappers over the browser's built-in speech features. No keys, no server. */

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Reads text aloud. Resolves when it ends, is stopped, or can't play. */
export function speak(text: string, lang = "en-IN"): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  const synth = window.speechSynthesis;
  synth.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const base = lang.slice(0, 2);
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang.replace("_", "-") === lang) ?? voices.find((v) => v.lang.startsWith(base));
    if (voice) u.voice = voice;
    // Some browsers never fire `end`, so don't wait forever.
    const limit = setTimeout(resolve, 3000 + text.length * 110);
    u.onend = u.onerror = () => {
      clearTimeout(limit);
      resolve();
    };
    synth.speak(u);
  });
}

export interface Recognizer {
  lang: string;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

/** Speech recognition, or null where the browser doesn't have it (Firefox, some in-app browsers). */
export function createRecognizer(): Recognizer | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, (new () => Recognizer) | undefined>;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}
