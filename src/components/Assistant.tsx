import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Square, Volume2, VolumeX } from "lucide-react";
import { Answer, findAnswer, SUGGESTIONS } from "@/data/answers";
import { createRecognizer, Recognizer, speak, stopSpeaking } from "@/lib/speech";

const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in your browser, or type your question.",
  "no-speech": "I didn't hear anything. Tap the microphone and try again.",
};

/** Ask about Raj by voice or text. Answers come from src/data/answers.ts. */
export default function Assistant() {
  const [state, setState] = useState<"idle" | "listening" | "speaking">("idle");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");
  const [sound, setSound] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const run = useRef(0);
  const mic = useRef<Recognizer | null>(null);

  const stop = useCallback(() => {
    run.current++;
    const m = mic.current;
    mic.current = null;
    m?.abort();
    stopSpeaking();
    setState("idle");
  }, []);

  useEffect(() => {
    setCanListen(!!createRecognizer());
    return () => {
      run.current++;
      mic.current?.abort();
      stopSpeaking();
    };
  }, []);

  const ask = async (text: string, aloud: boolean) => {
    const q = text.trim();
    if (!q) return;
    stop();
    const id = run.current;
    const found = findAnswer(q);
    setNotice("");
    setDraft("");
    setQuestion(q);
    setAnswer(found);
    if (!aloud) return;
    setState("speaking");
    await speak(found.text);
    if (run.current === id) setState("idle");
  };

  const listen = () => {
    stop();
    const m = createRecognizer();
    if (!m) return;
    mic.current = m;
    m.lang = "en-IN";
    m.interimResults = true;
    let heard = "";
    let failed = "";
    m.onresult = (e) => {
      heard = Array.from(e.results, (r) => r[0].transcript).join(" ");
      setQuestion(heard);
    };
    m.onerror = (e) => {
      failed = MIC_ERRORS[e.error] ?? "Voice input isn't working in this browser. Type your question instead.";
    };
    m.onend = () => {
      if (mic.current !== m) return;
      mic.current = null;
      if (heard) {
        setSound(true);
        ask(heard, true);
      } else {
        setState("idle");
        setNotice(failed || MIC_ERRORS["no-speech"]);
      }
    };
    setQuestion("");
    setAnswer(null);
    setNotice("");
    setState("listening");
    try {
      m.start();
    } catch {
      mic.current = null;
      setState("idle");
      setNotice(MIC_ERRORS["not-allowed"]);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft, sound);
  };

  const busy = state !== "idle";

  return (
    <div className="hero-ask">
      <div className="hero-answer">
        {question && <p style={{ color: "var(--text-muted)" }}>{question}</p>}
        {state === "listening" && !question && <p className="listening">Listening…</p>}
        <p aria-live="polite">{answer && <span key={question} className="answer">{answer.text}</span>}</p>
        {answer?.link && (
          <a key={question} href={answer.link.href} className="link answer inline-block mt-1.5 py-1">
            {answer.link.label}
          </a>
        )}
        {notice && (
          <p role="status" style={{ color: "var(--text-secondary)" }}>
            {notice}
          </p>
        )}
        {!question && !answer && !notice && state === "idle" && (
          <div className="hero-suggest">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="suggestion" onClick={() => ask(s, sound)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="ask-bar">
        <input
          name="question"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about Raj’s work…"
          aria-label="Ask about Raj’s work"
          autoComplete="off"
          enterKeyHint="send"
          className="min-w-0 flex-1 bg-transparent pr-3 h-12 text-base outline-none placeholder:text-[var(--text-muted)]"
        />
        <button
          type="button"
          className="icon-btn"
          aria-pressed={sound}
          aria-label="Read answers aloud"
          onClick={() => {
            if (sound) stopSpeaking();
            setSound(!sound);
          }}
        >
          {sound ? <Volume2 aria-hidden className="w-[18px] h-[18px]" /> : <VolumeX aria-hidden className="w-[18px] h-[18px]" />}
        </button>
        {busy ? (
          <button type="button" className="icon-btn icon-btn-main" aria-label="Stop" onClick={stop}>
            <Square aria-hidden className="w-4 h-4 fill-current" />
          </button>
        ) : draft.trim() || !canListen ? (
          <button type="submit" className="icon-btn icon-btn-main" aria-label="Ask">
            <ArrowUp aria-hidden className="w-[18px] h-[18px]" />
          </button>
        ) : (
          <button type="button" className="icon-btn icon-btn-main" aria-label="Ask by voice" onClick={listen}>
            <Mic aria-hidden className="w-[18px] h-[18px]" />
          </button>
        )}
      </form>
      {canListen && (
        <p className="text-xs mt-2.5" style={{ color: "var(--text-muted)" }}>
          Voice input uses your browser’s speech service.
        </p>
      )}
    </div>
  );
}
