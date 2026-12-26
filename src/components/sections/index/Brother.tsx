const PROJECTS = [
  {
    title: "Student Learning Agent",
    text: "Answers questions from research papers, scores how well the papers support each answer, and turns away anything off topic.",
    tech: "LangChain, ChromaDB, NeMo Guardrails, Streamlit",
    href: "https://github.com/raunitsingh/student-learning-agent",
  },
  {
    title: "YouTube Research Agent",
    text: "Searches the web for a topic and turns what it finds into a full video script, from the hook to the outro.",
    tech: "Tavily, Llama 3.3, Streamlit, Flask, MCP, Docker",
    href: "https://github.com/raunitsingh/Youtube-Content-Creation-Agent",
  },
];

/** Raunit's work, credited to him. */
export default function Brother() {
  return (
    <section id="brother" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <h2 className="section-title">Built by My Brother</h2>
      <p className="section-lead mb-10">
        Raunit Singh works on computer vision and edge AI. These two are his, and there are more on{" "}
        <a href="https://www.raunitsingh.in/" target="_blank" rel="noopener noreferrer" className="link text-[var(--text-primary)]">
          his site
        </a>
        .
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
        {PROJECTS.map((p) => (
          <article key={p.title} className="py-8 border-t border-[var(--border)]">
            <h3 className="text-2xl font-semibold tracking-tight mb-3">{p.title}</h3>
            <p className="body-text mb-4">{p.text}</p>
            <p className="text-sm mb-5 text-[var(--text-muted)]" translate="no">
              {p.tech}
            </p>
            <a href={p.href} target="_blank" rel="noopener noreferrer" className="link inline-block py-1">
              Raunit’s code<span className="sr-only"> for {p.title}</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
