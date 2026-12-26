import type { GetStaticPaths, GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import ProjectDemo from "@/components/ProjectDemo";
import { Project, PROJECTS } from "@/data/projects";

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
        <Link href={project.kind === "work" ? "/#work" : "/#projects"} className="link inline-block py-2">
          Back to {project.kind === "work" ? "work" : "projects"}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-10 lg:gap-14 items-center mt-12 mb-20">
          <div>
            <h1 className="text-4xl sm:text-6xl tracking-tight leading-[1.08] mb-5">{project.title}</h1>
            {project.status && <p className="note -mt-2 mb-4">{project.status}</p>}
            <p className="body-text sm:text-lg mb-5">{project.overview}</p>
            {project.technologies.length > 0 && (
              <p className="text-sm" style={{ color: "var(--text-muted)" }} translate="no">
                {project.technologies.join(", ")}
              </p>
            )}
          </div>
          <div className="min-w-0">
            <ProjectDemo id={project.id} />
          </div>
        </div>

        <dl>
          {project.highlights.map((h) => (
            <div
              key={h.title}
              className="grid grid-cols-1 lg:grid-cols-2 gap-2 lg:gap-16 py-8"
              style={{ borderTop: "1px solid var(--border)" }}
            >
              <dt className="text-2xl font-semibold font-[family-name:var(--serif)]">{h.title}</dt>
              <dd className="body-text">{h.text}</dd>
            </div>
          ))}
        </dl>

        <div className="pt-10" style={{ borderTop: "1px solid var(--border)" }}>
          <p className="text-sm mb-1" style={{ color: "var(--text-muted)" }}>
            Next project
          </p>
          <Link href={`/projects/${next.id}`} className="link text-2xl font-semibold font-[family-name:var(--serif)]">
            {next.title}
          </Link>
        </div>
      </main>
    </>
  );
}
