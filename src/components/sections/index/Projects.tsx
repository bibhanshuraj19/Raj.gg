import { ReactNode } from "react";
import Reveal from "@/components/Reveal";
import GradingDemo from "@/components/demos/GradingDemo";
import GuardrailDemo from "@/components/demos/GuardrailDemo";
import RetrievalDemo from "@/components/demos/RetrievalDemo";

interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  demo: ReactNode;
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <article
      className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center py-12"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <Reveal>
      <h3
        className="text-xl sm:text-2xl font-semibold tracking-tight mb-3"
        style={{ color: "var(--text-primary)" }}
      >
        {project.title}
      </h3>

      <p
        className="text-[15px] leading-[1.75] mb-6 max-w-3xl"
        style={{ color: "var(--text-secondary)" }}
      >
        {project.description}
      </p>

      <div className="flex flex-wrap gap-2">
        {project.technologies.map((tech) => (
          <span key={tech} className="chip">
            {tech}
          </span>
        ))}
      </div>
      </Reveal>
      <Reveal delay={0.1} className="min-w-0">{project.demo}</Reveal>
    </article>
  );
}

export default function Projects() {
  const projects: Project[] = [
    {
      id: "ai-evaluation-bot",
      demo: <GradingDemo />,
      title: "AI-Powered Evaluation Bot",
      description:
        "95% grading accuracy across 200+ student submissions. Automated 85% of evaluation steps, cutting grading time by 60%. Intelligent rubric matching and automated feedback generation.",
      technologies: ["Python", "OpenAI", "FastAPI"],
    },
    {
      id: "rag-chatbot",
      demo: <RetrievalDemo />,
      title: "Multi-Document RAG Chatbot",
      description:
        "Contextual Q&A over 500+ academic documents with 95% retrieval accuracy. 40% improvement in user satisfaction through claim validation. Vector similarity search for efficient document retrieval.",
      technologies: ["Python", "LangChain", "OpenAI", "PostgreSQL"],
    },
    {
      id: "learning-agent",
      demo: <GuardrailDemo />,
      title: "LLM-Powered Learning Agent",
      description:
        "RAG architecture for precise answers from research papers. NVIDIA NeMo Guardrails for content safety and quality. Custom RAGAS metrics for response quality evaluation.",
      technologies: ["Python", "LangChain", "NVIDIA NeMo", "Hugging Face"],
    },
  ];

  return (
    <section id="projects" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />

      <h2
        className="text-2xl sm:text-3xl font-bold tracking-tight mb-4"
        style={{ color: "var(--text-primary)" }}
      >
        What I&apos;ve Built
      </h2>
      <p
        className="text-sm mb-6"
        style={{ color: "var(--text-muted)" }}
      >
        A selection of AI-powered products and tools. Each one has a small demo you can play with.
      </p>

      <div>
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
    </section>
  );
}
