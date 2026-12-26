import Reveal from "@/components/Reveal";
import VoiceDemo from "@/components/demos/VoiceDemo";

const TECH = ["Python", "Deepgram", "OpenAI", "FastAPI", "WebSockets", "Pinecone", "Redis"];

export default function Voice() {
  return (
    <section id="voice" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <Reveal>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-5">Production Voice Agent Platform</h2>
          <p className="text-[15px] leading-[1.75] mb-4" style={{ color: "var(--text-secondary)" }}>
            Real-time STT/TTS voice agent with Deepgram and OpenAI response generation. A RAG pipeline with Pinecone
            keeps voice conversations aware of context.
          </p>
          <p className="text-[15px] leading-[1.75] mb-7" style={{ color: "var(--text-secondary)" }}>
            The FastAPI and WebSockets backend responds in under a second and handles concurrent sessions at scale.
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {TECH.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
          <a
            href="https://github.com/bibhanshuraj19/VoiceAgent"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            VoiceAgent on GitHub
          </a>
        </Reveal>
        <Reveal delay={0.1}>
          <VoiceDemo />
        </Reveal>
      </div>
    </section>
  );
}
