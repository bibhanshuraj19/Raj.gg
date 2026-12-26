import Link from "next/link";
import ProjectDemo from "@/components/ProjectDemo";
import Reveal from "@/components/Reveal";
import { PROJECTS } from "@/data/projects";

export default function Projects() {
  return (
    <section id="projects" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <h2 className="section-title">What I&apos;ve Built</h2>
      <p className="section-lead mb-6">
        A selection of AI-powered products and tools. Each scene shows how it works, and you can play with it.
      </p>

      {PROJECTS.map((p) => (
        <article
          key={p.id}
          className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 lg:gap-14 items-center py-16"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <Reveal>
            <h3 className="text-2xl font-semibold tracking-tight mb-3">{p.title}</h3>
            {p.status && <p className="text-[15px] text-[var(--accent)] -mt-1 mb-3">{p.status}</p>}
            <p className="body-text mb-4">{p.summary}</p>
            {p.technologies.length > 0 && (
              <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }} translate="no">
                {p.technologies.join(", ")}
              </p>
            )}
            <Link href={`/projects/${p.id}`} className="link inline-block py-1">
              How it works<span className="sr-only">: {p.title}</span>
            </Link>
          </Reveal>
          <div className="min-w-0">
            <ProjectDemo id={p.id} />
          </div>
        </article>
      ))}
    </section>
  );
}
