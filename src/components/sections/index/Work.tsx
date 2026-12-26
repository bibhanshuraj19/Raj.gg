import dynamic from "next/dynamic";
import Link from "next/link";
import { ReactNode, useRef } from "react";
import InspectionDemo from "@/components/demos/InspectionDemo";
import { PROJECTS } from "@/data/projects";

const StoryScene = dynamic(() => import("@/components/scenes/StoryScene"), { ssr: false });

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

function Job({ company, role, when, children }: { company: string; role: string; when: string; children: ReactNode }) {
  return (
    <div className="grid lg:grid-cols-[1fr_1.3fr] gap-x-14 gap-y-5">
      <div>
        <h3 className="item-title">{company}</h3>
        <p className="mt-2">{role}</p>
        <p className="text-[var(--text-muted)]">{when}</p>
      </div>
      <div className="body-text sm:text-lg lg:pt-2">{children}</div>
    </div>
  );
}

export default function Work() {
  const steps = useRef<HTMLDivElement>(null);
  const pcb = PROJECTS.find((p) => p.id === "pcb-inspection")!;

  return (
    <section id="work" className="wrap space">
      <h2 className="section-title mb-16 lg:mb-24">Work</h2>

      <Job company="Makunai Global" role="AI Engineer and Lead Developer" when="Dec 2025 to Jun 2026">
        <p>
          Production voice agents, end to end: speech recognition, response generation and speech, on a real-time backend
          that scales.
        </p>
        <p className="text-base mt-4 text-[var(--text-muted)]" translate="no">
          Python, Deepgram, OpenAI, FastAPI, WebSockets, Pinecone, Redis
        </p>
      </Job>

      <div id="voice" className="anchor lg:grid lg:grid-cols-[1.15fr_1fr] lg:gap-12 mt-8">
        <div
          role="img"
          aria-label="A cloud of ink dots that becomes a microphone, a neural network, a calendar and a sound wave as you scroll"
          className="story-stage"
        >
          <StoryScene steps={steps} />
        </div>
        <div ref={steps} className="relative">
          {STEPS.map((s) => (
            <article key={s.title} className="min-h-[58svh] lg:min-h-[92svh] flex flex-col justify-center items-start">
              <h4 className="font-[family-name:var(--serif)] font-semibold text-3xl sm:text-5xl tracking-tight leading-[1.1] mb-4">{s.title}</h4>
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

      <div className="space">
        <Job company="SmartLink Holdings" role="Engineering Intern, Goa" when="May to Jul 2024">
          <p>{pcb.summary}</p>
          <p className="mt-4">
            I also built a warehouse inventory system with Python and PostgreSQL. It cut the time spent logging parts by about
            40%.
          </p>
          <p className="text-base mt-4 text-[var(--text-muted)]" translate="no">
            YOLOv7, OpenCV, Python, PostgreSQL
          </p>
          <Link href="/projects/pcb-inspection" className="link inline-block mt-4 py-1 text-base text-[var(--text-primary)]">
            How the inspection works
          </Link>
        </Job>
        <div className="mt-12 lg:mt-16 max-w-4xl lg:ml-auto">
          <InspectionDemo />
        </div>
      </div>
    </section>
  );
}
