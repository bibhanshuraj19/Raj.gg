import type { GetStaticPaths, GetStaticProps } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import RakedLine from "@/components/RakedLine";
import Show from "@/components/Show";
import { Project, PROJECTS } from "@/data/projects";
import { reveal } from "@/lib/reveal";

interface Props {
  project: Project;
  next: Pick<Project, "id" | "title">;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: PROJECTS.map(({ id }) => ({ params: { id } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = ({ params }) => {
  const i = PROJECTS.findIndex((p) => p.id === params?.id);
  const { id, title } = PROJECTS[(i + 1) % PROJECTS.length];
  return { props: { project: PROJECTS[i], next: { id, title } } };
};

export default function ProjectPage({ project, next }: Props) {
  return (
    <>
      <Head>
        <title>{`${project.title} by Bibhanshu Raj`}</title>
        <meta key="description" name="description" content={project.overview} />
      </Head>
      <main id="main" className="wrap pt-8 pb-24">
        <Link href={project.kind === "work" ? "/#work" : "/#projects"} className="link relative z-10 inline-block py-2">
          <ArrowLeft aria-hidden className="arrow arrow-back" />
          Back to {project.kind === "work" ? "work" : "projects"}
        </Link>

        <div className="mt-8 lg:-mt-6 mb-20 lg:mb-10">
          <Show id={project.id}>
            <h1 className="text-4xl sm:text-6xl tracking-tight leading-[1.08]">{project.title}</h1>
            {project.status && <p className="note mt-3">{project.status}</p>}
            <p className="body-text sm:text-lg mt-5">{project.overview}</p>
            {project.technologies.length > 0 && (
              <p className="text-[15px] mt-3 text-[var(--text-muted)]" translate="no">
                {project.technologies.join(", ")}
              </p>
            )}
          </Show>
        </div>

        <dl>
          {project.highlights.map((h, i) => (
            <div key={h.title} className="tools">
              <RakedLine at={[0.68, 0.24, 0.5, 0.82][i % 4]} />
              <dt className="text-2xl font-semibold font-[family-name:var(--serif)]" {...reveal("up", 1)}>{h.title}</dt>
              <dd className="body-text" {...reveal("up", 2)}>{h.text}</dd>
            </div>
          ))}
        </dl>

        <div>
          <RakedLine at={0.4} />
          <p className="text-sm mb-1" style={{ color: "var(--text-muted)" }}>
            Next project
          </p>
          <Link href={`/projects/${next.id}`} className="link text-2xl font-semibold font-[family-name:var(--serif)]">
            {next.title}
            <ArrowRight aria-hidden className="arrow" />
          </Link>
        </div>
      </main>
    </>
  );
}
