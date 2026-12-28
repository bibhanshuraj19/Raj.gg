/*
 * What the assistant at the top of the page can answer.
 * It picks the entry with the most matching keywords, so to teach it
 * something new, add an entry here. Keep answers short: they are read aloud.
 */
export interface Answer {
  keywords: string[];
  text: string;
  link?: { label: string; href: string };
}

export const SUGGESTIONS = ["What does Raj build?", "Tell me about the voice agent", "Where has he worked?"];

export const ANSWERS: Answer[] = [
  {
    keywords: ["voice", "agent", "speech", "call", "deepgram", "barge", "interrupt"],
    text: "It's a real-time voice agent platform that Raj built at Makunai Global. Deepgram handles the speech, OpenAI writes the replies, and a FastAPI backend answers in under a second.",
    link: { label: "See how it works", href: "#voice" },
  },
  {
    keywords: ["build", "built", "do", "does", "project", "projects", "made", "make", "portfolio"],
    text: "Raj builds voice agents and retrieval systems. His projects include a voice agent platform, a bot that grades code, a chatbot over 500 plus documents, and a learning agent for research papers.",
    link: { label: "See the projects", href: "#projects" },
  },
  {
    keywords: ["rag", "chatbot", "document", "documents", "retrieval", "langchain", "search"],
    text: "The RAG chatbot answers questions over 500 plus academic documents, and checks each claim against its sources before replying.",
    link: { label: "Read about the chatbot", href: "/projects/rag-chatbot" },
  },
  {
    keywords: ["grade", "grading", "grades", "evaluation", "evaluate", "student", "submissions", "exam"],
    text: "The evaluation bot graded more than 200 student submissions with 95 percent accuracy, and cut grading time by 60 percent.",
    link: { label: "Read about the grading bot", href: "/projects/ai-evaluation-bot" },
  },
  {
    keywords: ["pcb", "circuit", "board", "boards", "inspection", "camera", "vision", "goa", "factory", "yolo", "opencv"],
    text: "At SmartLink Holdings in Goa, Raj and his team trained a YOLOv7 model to find part errors on circuit boards from a live camera feed. It was over 94 percent accurate.",
    link: { label: "Watch the inspection line", href: "/projects/pcb-inspection" },
  },
  {
    keywords: ["youtube", "video", "videos", "script", "scripts"],
    text: "Raj is building a YouTube research agent now. You give it a topic, it researches the web, and it writes the video script.",
    link: { label: "See the preview", href: "/projects/youtube-research-agent" },
  },
  {
    keywords: ["learning", "paper", "papers", "research", "guardrail", "guardrails", "nemo", "ragas"],
    text: "The learning agent answers from research papers. NVIDIA NeMo Guardrails keep it on topic, and RAGAS metrics check the quality of its answers.",
    link: { label: "Read about the learning agent", href: "/projects/learning-agent" },
  },
  {
    keywords: ["work", "worked", "working", "job", "experience", "company", "intern", "internship", "makunai", "smartlink"],
    text: "Raj was AI Engineer and Lead Developer at Makunai Global from December 2025 to December 2026. Before that, he was an engineering intern at SmartLink Holdings.",
    link: { label: "See his work", href: "#work" },
  },
  {
    keywords: ["study", "studies", "studied", "college", "university", "degree", "education", "bits", "pilani"],
    text: "He studies Computer Science and Information Technology at BITS Pilani.",
    link: { label: "See his education", href: "#about" },
  },
  {
    keywords: ["skill", "skills", "stack", "tech", "language", "languages", "tools", "python", "pytorch", "use", "uses"],
    text: "Mostly Python, with PyTorch, LangChain and Hugging Face for AI, and FastAPI, Docker, PostgreSQL and Redis behind it.",
    link: { label: "See the full stack", href: "#stack" },
  },
  {
    keywords: ["contact", "email", "mail", "hire", "hiring", "reach", "touch", "message", "available"],
    text: "Email is best: rajbibhanshu19 at gmail dot com.",
    link: { label: "Email Raj", href: "mailto:rajbibhanshu19@gmail.com" },
  },
  {
    keywords: ["who", "raj", "bibhanshu", "about", "name"],
    text: "Bibhanshu Raj is an AI engineer who takes voice agents and retrieval systems from research to production.",
    link: { label: "More about Raj", href: "#about" },
  },
  {
    keywords: ["hello", "hi", "hey", "namaste"],
    text: "Hi! Ask me about Raj's projects, his experience, or how to reach him.",
  },
];

export const FALLBACK: Answer = {
  keywords: [],
  text: "I don't know that one. I can tell you about Raj's projects, experience, skills, or how to reach him.",
  link: { label: "Ask Raj by email", href: "mailto:rajbibhanshu19@gmail.com" },
};

export function findAnswer(question: string): Answer {
  const words = question.toLowerCase().match(/[a-z]+/g) ?? [];
  let best = FALLBACK;
  let top = 0;
  for (const a of ANSWERS) {
    // The person's own name is in most questions, so it counts for less.
    const score = words.reduce((n, w) => n + (a.keywords.includes(w) ? (["raj", "do", "does", "about", "who", "use"].includes(w) ? 0.4 : 1) : 0), 0);
    if (score > top) {
      top = score;
      best = a;
    }
  }
  return best;
}
