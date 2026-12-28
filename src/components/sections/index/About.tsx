import { reveal } from "@/lib/reveal";

const COURSES = [
  "Artificial Intelligence",
  "Machine Learning",
  "Operating Systems",
  "Computer Architecture",
  "Data Structures and Algorithms",
  "Database Systems",
];

export default function About() {
  return (
    <section id="about" className="wrap space">
      <div className="grid lg:grid-cols-12 gap-x-14 gap-y-12">
        <div className="lg:col-span-7">
          <h2 className="section-title" {...reveal("title")}>About</h2>
          <div className="mt-10 space-y-5 body-text sm:text-lg" {...reveal("group")}>
            <p>
              I&apos;m Bibhanshu Raj, an AI engineer. I build machine learning systems from start to finish, from training
              custom models to running them at scale.
            </p>
            <p>
              I work on voice agents, RAG pipelines and the infrastructure behind them. I believe the best AI isn&apos;t the
              most complex. It&apos;s the one that reliably helps the people who use it.
            </p>
            <p>When I&apos;m not building, I&apos;m reading new machine learning research and trying it out.</p>
          </div>
        </div>
        <div className="lg:col-span-5 lg:pt-6" {...reveal("group")}>
          <img src="/me.webp" alt="Bibhanshu Raj" width={150} height={150} loading="lazy" draggable={false} className="w-[150px] h-[150px] mb-10" />
          <h3 className="text-2xl">BITS Pilani</h3>
          <p className="mt-1">B.Sc. Computer Science and Information Technology</p>
          <p className="text-[var(--text-muted)]">Aug 2022 to present</p>
          <p className="mt-4 text-[var(--text-secondary)] leading-relaxed">{COURSES.join(", ")}</p>
        </div>
      </div>
    </section>
  );
}
