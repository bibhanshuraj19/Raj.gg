import RakedLine from "@/components/RakedLine";
import { reveal } from "@/lib/reveal";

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

/* Where the pebble lies in each divider. */
const PEBBLES = [0.31, 0.74, 0.18, 0.56, 0.86];

export default function Stack() {
  return (
    <section id="stack" className="wrap space">
      <h2 className="section-title mb-10 lg:mb-14" {...reveal("title")}>Tools I use</h2>
      <dl>
        {STACK.map((group, i) => (
          <div key={group.title} className="tools">
            <RakedLine at={PEBBLES[i % PEBBLES.length]} />
            <dt className="text-[var(--text-muted)] md:pt-2" {...reveal("up", 1)}>{group.title}</dt>
            <dd className="flex flex-wrap gap-x-7 gap-y-0.5" translate="no" {...reveal("group")}>
              {group.items.map(([name, link]) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tool"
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
