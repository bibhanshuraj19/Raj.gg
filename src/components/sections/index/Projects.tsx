import Link from "next/link";
import ProjectDemo from "@/components/ProjectDemo";
import { Project, PROJECTS } from "@/data/projects";

function Item({ p, flip }: { p: Project; flip: boolean }) {
  return (
    <article className="grid lg:grid-cols-12 gap-x-14 gap-y-10 items-center">
      <div className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
        <h3 className="item-title">{p.title}</h3>
        {p.status && <p className="note mt-2">{p.status}</p>}
        <p className="body-text mt-5">{p.summary}</p>
        {p.technologies.length > 0 && (
          <p className="text-[15px] mt-4 text-[var(--text-muted)]" translate="no">
            {p.technologies.join(", ")}
          </p>
        )}
        <Link href={`/projects/${p.id}`} className="link inline-block mt-5 py-1">
          How it works<span className="sr-only">: {p.title}</span>
        </Link>
      </div>
      <div className="lg:col-span-7 min-w-0">
        <ProjectDemo id={p.id} />
      </div>
    </article>
  );
}

const of = (kind: Project["kind"]) => PROJECTS.filter((p) => p.kind === kind);

export default function Projects() {
  return (
    <>
      <section id="projects" className="wrap space">
        <h2 className="section-title">Projects</h2>
        <p className="section-lead">Each scene shows how a project works, and you can play with it.</p>
        <div className="mt-16 lg:mt-24 space-y-28 lg:space-y-44">
          {of("project").map((p, i) => (
            <Item key={p.id} p={p} flip={i % 2 === 1} />
          ))}
        </div>
      </section>

      <section id="next" className="wrap space">
        <h2 className="section-title">Building now</h2>
        <div className="mt-16 lg:mt-20">
          {of("next").map((p) => (
            <Item key={p.id} p={p} flip={false} />
          ))}
        </div>
      </section>
    </>
  );
}
