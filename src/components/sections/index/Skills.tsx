const STACK: { title: string; items: [name: string, link: string][] }[] = [
  {
    title: "AI and machine learning",
    items: [
      ["PyTorch", "https://pytorch.org/"],
      ["TensorFlow", "https://www.tensorflow.org/"],
      ["Scikit-Learn", "https://scikit-learn.org/"],
      ["Hugging Face", "https://huggingface.co/"],
      ["LangChain", "https://www.langchain.com/"],
      ["OpenAI", "https://openai.com/"],
      ["NVIDIA NeMo", "https://www.nvidia.com/en-us/ai-data-science/products/nemo/"],
    ],
  },
  {
    title: "Languages",
    items: [
      ["Python", "https://www.python.org/"],
      ["C/C++", "https://isocpp.org/"],
      ["SQL", "https://www.mysql.com/"],
      ["TypeScript", "https://www.typescriptlang.org/"],
    ],
  },
  {
    title: "Infrastructure",
    items: [
      ["FastAPI", "https://fastapi.tiangolo.com/"],
      ["Docker", "https://www.docker.com/"],
      ["PostgreSQL", "https://www.postgresql.org/"],
      ["Git", "https://git-scm.com/"],
      ["Redis", "https://redis.io/"],
      ["Pinecone", "https://www.pinecone.io/"],
    ],
  },
  {
    title: "Data science",
    items: [
      ["Pandas", "https://pandas.pydata.org/"],
      ["NumPy", "https://numpy.org/"],
      ["OpenCV", "https://opencv.org/"],
    ],
  },
];

export default function Skills() {
  return (
    <section id="skills" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <h2 className="section-title">Tech Stack</h2>
      <p className="section-lead mb-10">The tools and technologies I work with daily.</p>
      <dl>
        {STACK.map((group) => (
          <div
            key={group.title}
            className="grid grid-cols-1 md:grid-cols-[14rem_1fr] gap-x-8 gap-y-2 py-6"
            style={{ borderTop: "1px solid var(--border)" }}
          >
            <dt className="text-sm md:pt-1.5" style={{ color: "var(--text-muted)" }}>
              {group.title}
            </dt>
            <dd className="flex flex-wrap gap-x-6 sm:gap-x-8 gap-y-1" translate="no">
              {group.items.map(([name, link]) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg sm:text-xl font-medium py-1 transition-colors duration-200 hover:text-[var(--accent)]"
                >
                  {name}
                </a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
