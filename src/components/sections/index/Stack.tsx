const STACK: { title: string; items: [name: string, link: string][] }[] = [
  {
    title: "Voice",
    items: [
      ["Deepgram", "https://deepgram.com/"],
      ["OpenAI", "https://openai.com/"],
      ["ElevenLabs", "https://elevenlabs.io/"],
      ["WebSockets", "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API"],
    ],
  },
  {
    title: "Language models and RAG",
    items: [
      ["LangChain", "https://www.langchain.com/"],
      ["Pinecone", "https://www.pinecone.io/"],
      ["NVIDIA NeMo", "https://www.nvidia.com/en-us/ai-data-science/products/nemo/"],
      ["Hugging Face", "https://huggingface.co/"],
    ],
  },
  {
    title: "Vision and machine learning",
    items: [
      ["YOLOv7", "https://github.com/WongKinYiu/yolov7"],
      ["OpenCV", "https://opencv.org/"],
      ["PyTorch", "https://pytorch.org/"],
      ["TensorFlow", "https://www.tensorflow.org/"],
      ["Scikit-Learn", "https://scikit-learn.org/"],
      ["Pandas", "https://pandas.pydata.org/"],
      ["NumPy", "https://numpy.org/"],
    ],
  },
  {
    title: "Backend",
    items: [
      ["Python", "https://www.python.org/"],
      ["FastAPI", "https://fastapi.tiangolo.com/"],
      ["PostgreSQL", "https://www.postgresql.org/"],
      ["Redis", "https://redis.io/"],
      ["Docker", "https://www.docker.com/"],
      ["Git", "https://git-scm.com/"],
    ],
  },
  {
    title: "Also",
    items: [
      ["C/C++", "https://isocpp.org/"],
      ["TypeScript", "https://www.typescriptlang.org/"],
      ["SQL", "https://en.wikipedia.org/wiki/SQL"],
    ],
  },
];

export default function Stack() {
  return (
    <section id="stack" className="wrap space">
      <h2 className="section-title mb-12 lg:mb-16">Tools I use</h2>
      <dl>
        {STACK.map((group) => (
          <div key={group.title} className="grid md:grid-cols-[1fr_1.9fr] gap-x-14 gap-y-1 py-6 border-t border-[var(--border)]">
            <dt className="text-[var(--text-muted)] md:pt-1">{group.title}</dt>
            <dd className="flex flex-wrap gap-x-6 gap-y-0.5" translate="no">
              {group.items.map(([name, link]) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xl py-1 transition-colors duration-200 hover:text-[var(--accent)]"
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
