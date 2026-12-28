import { ArrowRight } from "lucide-react";
import Link from "next/link";
import Show from "@/components/Show";
import { Project, PROJECTS } from "@/data/projects";
import { reveal } from "@/lib/reveal";

function Item({ p, flip }: { p: Project; flip: boolean }) {
  return (
    <Show id={p.id} flip={flip}>
      <h3 className="item-title">{p.title}</h3>
      {p.status && <p className="note mt-2">{p.status}</p>}
      <p className="body-text mt-4">{p.summary}</p>
      {p.technologies.length > 0 && (
        <p className="text-[15px] mt-3 text-[var(--text-muted)]" translate="no">
          {p.technologies.join(", ")}
        </p>
      )}
      <Link href={`/projects/${p.id}`} className="link inline-block mt-3 py-1">
        How it works<span className="sr-only">: {p.title}</span>
        <ArrowRight aria-hidden className="arrow" />
      </Link>
    </Show>
  );
}

const of = (kind: Project["kind"]) => PROJECTS.filter((p) => p.kind === kind);

export default function Projects() {
  return (
    <>
      <section id="projects" className="wrap space">
        <h2 className="section-title" {...reveal("title")}>Projects</h2>
        <p className="section-lead" {...reveal("up", 2)}>Each scene shows how a project works, and you can play with it.</p>
        <div className="mt-14 lg:mt-6 space-y-28 lg:space-y-16">
          {of("project").map((p, i) => (
            <Item key={p.id} p={p} flip={i % 2 === 1} />
          ))}
        </div>
      </section>

      <section id="next" className="wrap space">
        <h2 className="section-title" {...reveal("title")}>Building now</h2>
        <div className="mt-14 lg:mt-6">
          {of("next").map((p) => (
            <Item key={p.id} p={p} flip={false} />
          ))}
        </div>
      </section>
    </>
  );
}
