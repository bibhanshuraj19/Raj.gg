import { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { speak, stopSpeaking } from "@/lib/speech";
import { useCanvas } from "@/lib/useCanvas";

/*
 * To add a conversation, add an entry to SCRIPTS.
 * `interrupt` is what the caller says if the visitor presses "Interrupt".
 */
interface Turn {
  user: string;
  action?: string;
  reply: string;
}
interface Script extends Turn {
  label: string;
  lang?: string;
  interrupt: Turn;
}

const SCRIPTS: Script[] = [
  {
    label: "Book a call",
    user: "Schedule a counseling session tomorrow at 3 PM.",
    action: "Calendar: create event, 3:00 PM",
    reply: "Done. Your counseling session is booked for tomorrow at 3 PM. Would you like a reminder before it starts?",
    interrupt: {
      user: "Wait, make it 4 instead.",
      action: "Calendar: update event, 4:00 PM",
      reply: "No problem, I've moved it to 4 PM.",
    },
  },
  {
    label: "हिंदी में",
    lang: "hi",
    user: "कल शाम पाँच बजे मीटिंग रख दो।",
    action: "Calendar: create event, 5:00 PM",
    reply: "ठीक है, कल शाम पाँच बजे की मीटिंग बुक हो गई है। क्या मैं आपको पहले याद दिला दूँ?",
    interrupt: {
      user: "रुको, छह बजे कर दो।",
      action: "Calendar: update event, 6:00 PM",
      reply: "जी, अब मीटिंग छह बजे है।",
    },
  },
  {
    label: "Cancel it",
    user: "Cancel my meeting.",
    action: "Calendar: delete event",
    reply: "Your meeting is cancelled. If you want to pick another time, just tell me the day and I'll find a slot.",
    interrupt: {
      user: "Actually, Friday at 11.",
      action: "Calendar: create event, Friday 11:00 AM",
      reply: "Booked for Friday at 11 AM.",
    },
  },
];

type Phase = "idle" | "listen" | "think" | "speak";
interface Line {
  who: "You" | "Agent" | "Action";
  text: string;
  cut?: boolean;
}

const STAGES: { phase: Phase; name: string; detail: string }[] = [
  { phase: "listen", name: "Listen", detail: "Speech to text" },
  { phase: "think", name: "Think", detail: "Language model" },
  { phase: "speak", name: "Speak", detail: "Text to speech" },
];

export default function VoiceDemo() {
  const [script, setScript] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [interrupted, setInterrupted] = useState(false);
  const [sound, setSound] = useState(false);
  const soundOn = useRef(false);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.4 });

  const play = useCallback(async (turn: Turn, keep: Line[], lang = "en") => {
    const id = ++run.current;
    stopSpeaking();
    const alive = () => run.current === id;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let done = keep;

    const type = async (who: Line["who"], text: string, ms: number) => {
      const chars = Array.from(text);
      for (let i = still ? chars.length : 1; i <= chars.length; i++) {
        if (!alive()) return;
        setLines([...done, { who, text: chars.slice(0, i).join("") }]);
        await wait(ms);
      }
      done = [...done, { who, text }];
    };

    setPhase("listen");
    setLines(done);
    await wait(350);
    await type("You", turn.user, 38);
    if (!alive()) return;
    setPhase("think");
    await wait(700);
    if (!alive()) return;
    if (turn.action) {
      done = [...done, { who: "Action", text: turn.action }];
      setLines(done);
      await wait(600);
      if (!alive()) return;
    }
    setPhase("speak");
    const voice = soundOn.current ? speak(turn.reply, `${lang}-IN`) : Promise.resolve();
    await type("Agent", turn.reply, soundOn.current ? 62 : 42);
    await voice;
    if (alive()) setPhase("idle");
  }, []);

  const start = useCallback(
    (i: number) => {
      setScript(i);
      setInterrupted(false);
      play(SCRIPTS[i], [], SCRIPTS[i].lang);
    },
    [play]
  );

  const interrupt = () => {
    setInterrupted(true);
    const kept = lines.map((l, i) => (i === lines.length - 1 ? { ...l, cut: true } : l));
    play(SCRIPTS[script].interrupt, kept, SCRIPTS[script].lang);
  };

  useEffect(() => {
    if (seen && run.current === 0) start(0);
  }, [seen, start]);

  useEffect(
    () => () => {
      run.current++;
      stopSpeaking();
    },
    []
  );

  const level = useRef(0);
  const wave = useCanvas((ctx, w, h, t, dt) => {
    const target = phase === "listen" ? 0.7 : phase === "speak" ? 1 : phase === "think" ? 0.16 : 0.05;
    level.current += (target - level.current) * Math.min(1, dt * 7);
    const step = 6;
    const n = Math.floor(w / step);
    ctx.fillStyle = phase === "speak" ? "#34d399" : phase === "idle" ? "#555555" : "#ededed";
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const envelope = Math.sin(Math.PI * u) ** 1.4;
      const v = Math.abs(
        Math.sin(i * 0.55 + t * 7) * 0.5 + Math.sin(i * 0.21 - t * 4.3) * 0.35 + Math.sin(i * 1.3 + t * 11) * 0.25
      );
      const bar = Math.max(2, v * envelope * level.current * h * 0.9);
      ctx.fillRect(i * step, (h - bar) / 2, 2, bar);
    }
  });

  const canInterrupt = phase === "speak" && !interrupted;

  return (
    <div ref={box} className="card p-5 sm:p-6">
      <canvas ref={wave} className="block w-full h-16" aria-hidden />

      <ol className="grid grid-cols-3 gap-3 mt-5">
        {STAGES.map((s) => {
          const on = s.phase === phase;
          return (
            <li
              key={s.name}
              className="pt-3 transition-colors duration-300"
              style={{ borderTop: `1px solid ${on ? "var(--accent)" : "var(--border-hover)"}` }}
            >
              <p
                className="text-sm font-medium transition-colors duration-300"
                style={{ color: on ? "var(--text-primary)" : "var(--text-secondary)" }}
              >
                {s.name}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                {s.detail}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 h-[312px] sm:h-[264px] flex flex-col justify-end gap-3 overflow-hidden" lang={SCRIPTS[script].lang}>
        {lines.map((l, i) =>
          l.who === "Action" ? (
            <p key={i} lang="en" className="text-sm" style={{ color: "var(--accent)" }}>
              {l.text}
            </p>
          ) : (
            <div key={i} className="text-[15px] leading-relaxed">
              <span lang="en" className="block text-xs" style={{ color: "var(--text-muted)" }}>
                {l.who}
              </span>
              <span style={{ color: l.who === "You" ? "var(--text-secondary)" : "var(--text-primary)" }}>
                {l.text}
                {l.cut && "…"}
              </span>
            </div>
          )
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-6">
        {SCRIPTS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            lang={s.lang}
            className="pill"
            aria-pressed={i === script}
            onClick={() => start(i)}
          >
            {s.label}
          </button>
        ))}
        <button type="button" className="pill pill-accent sm:ml-auto" disabled={!canInterrupt} onClick={interrupt}>
          Interrupt
        </button>
      </div>
      <button
        type="button"
        aria-pressed={sound}
        className="flex items-center gap-2 text-sm mt-4 py-2 hover:text-[var(--accent)] transition-colors"
        onClick={() => {
          soundOn.current = !sound;
          setSound(!sound);
          if (sound) stopSpeaking();
          else start(script);
        }}
      >
        {sound ? <Volume2 aria-hidden className="w-4 h-4" /> : <VolumeX aria-hidden className="w-4 h-4" />}
        {sound ? "Sound is on" : "Hear it out loud"}
      </button>
      <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
        Try it: press Interrupt while the agent is speaking. This is a scripted simulation.
      </p>
    </div>
  );
}
