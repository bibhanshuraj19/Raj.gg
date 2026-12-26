import dynamic from "next/dynamic";
import { useRef } from "react";
import VoiceDemo from "@/components/demos/VoiceDemo";

const StoryScene = dynamic(() => import("@/components/scenes/StoryScene"), { ssr: false });

const TECH = ["Python", "Deepgram", "OpenAI", "FastAPI", "WebSockets", "Pinecone", "Redis"];

const STEPS = [
  {
    title: "First, it listens",
    text: "Deepgram turns the caller’s speech into text in real time, while the conversation is still going.",
  },
  {
    title: "Then it thinks",
    text: "OpenAI writes the reply. A RAG pipeline on Pinecone finds the context it needs, so the conversation stays on track.",
  },
  {
    title: "It gets things done",
    text: "My open-source VoiceAgent also acts on what it hears. Ask for a session tomorrow at 3 and it books it in Google Calendar.",
    link: { label: "VoiceAgent on GitHub", href: "https://github.com/bibhanshuraj19/VoiceAgent" },
  },
  {
    title: "And it talks back",
    text: "FastAPI and WebSockets bring the answer back in under a second, with many conversations running at once.",
  },
];

export default function Voice() {
  const steps = useRef<HTMLDivElement>(null);

  return (
    <section id="voice" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <h2 className="section-title">Production Voice Agent Platform</h2>
      <p className="section-lead">A real-time voice agent, from the first word it hears to the answer it speaks.</p>
      <p className="text-sm mt-4 text-[var(--text-muted)]" translate="no">
        {TECH.join(", ")}
      </p>

      <div className="lg:grid lg:grid-cols-[1.15fr_1fr] lg:gap-12 mt-6">
        <div
          role="img"
          aria-label="A cloud of points that becomes a microphone, a neural network, a calendar and a sound wave as you scroll"
          className="story-stage"
        >
          <StoryScene steps={steps} />
        </div>
        <div ref={steps} className="relative">
          {STEPS.map((s) => (
            <article key={s.title} className="min-h-[58svh] lg:min-h-[92svh] flex flex-col justify-center items-start">
              <h3 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05] mb-4">{s.title}</h3>
              <p className="body-text sm:text-lg">{s.text}</p>
              {s.link && (
                <a href={s.link.href} target="_blank" rel="noopener noreferrer" className="link inline-block mt-4 py-1">
                  {s.link.label}
                </a>
              )}
            </article>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center mt-16">
        <div>
          <h3 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4">Try a conversation</h3>
          <p className="body-text">Pick one, turn the sound on, and cut the agent off while it&apos;s talking.</p>
        </div>
        <VoiceDemo />
      </div>
    </section>
  );
}
