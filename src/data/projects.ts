export interface Project {
  id: string;
  /** Where it goes on the homepage: under Work, Projects, or Building now. */
  kind: "work" | "project" | "next";
  title: string;
  summary: string;
  overview: string;
  highlights: { title: string; text: string }[];
  technologies: string[];
  /** A short line under the title: where it was done, or that it is still being built. */
  status?: string;
}

export const PROJECTS: Project[] = [
  {
    id: "ai-evaluation-bot",
    kind: "project",
    title: "AI-Powered Evaluation Bot",
    summary:
      "95% grading accuracy across 200+ student submissions. Automated 85% of evaluation steps, cutting grading time by 60%. Intelligent rubric matching and automated feedback generation.",
    overview:
      "An evaluation system that uses the OpenAI API to grade student code. It assesses logic, syntax and efficiency, and gives each student personal feedback.",
    highlights: [
      { title: "95% grading accuracy", text: "Measured across 200+ student submissions, scoring code logic, syntax and efficiency." },
      { title: "85% of steps automated", text: "Cut manual grading time by 60% during the test setup for the coding mid-semester exam." },
      { title: "Feedback students can use", text: "Points out logical errors in each submission and suggests how to fix them, so less manual review is needed." },
    ],
    technologies: ["Python", "OpenAI", "FastAPI"],
  },
  {
    id: "rag-chatbot",
    kind: "project",
    title: "Multi-Document RAG Chatbot",
    summary:
      "Contextual Q&A over 500+ academic documents with 95% retrieval accuracy. 40% improvement in user satisfaction through claim validation. Vector similarity search for efficient document retrieval.",
    overview:
      "A retrieval-augmented chatbot built with LangChain and GPT-3.5. It answers questions over 500+ academic documents, with a claim validation engine that checks answers against their sources.",
    highlights: [
      { title: "95% accuracy", text: "In source-grounded answers across 500+ academic documents." },
      { title: "Claims are checked", text: "Multi-turn conversations retrieve, verify and combine information across documents. This improved user satisfaction by an estimated 40%." },
      { title: "Vague questions still work", text: "Restructures 80% of indirect queries into ones it can act on, with reliable fallback replies for the rest." },
    ],
    technologies: ["Python", "LangChain", "OpenAI", "PostgreSQL"],
  },
  {
    id: "pcb-inspection",
    kind: "work",
    status: "Internship at SmartLink Holdings, Goa, 2024",
    title: "PCB Inspection on a Live Camera",
    summary:
      "Finds part errors on circuit boards from a live camera feed, with over 94% accuracy. Our team built it and trained the YOLOv7 model during my internship.",
    overview:
      "A computer vision system that watches circuit boards through a live camera and spots errors in their parts. I built it with the team at SmartLink Holdings during my engineering internship.",
    highlights: [
      { title: "Over 94% accurate", text: "At detecting part errors on circuit boards." },
      { title: "Our own trained model", text: "We trained YOLOv7 to recognize part errors, and built the system around it with OpenCV." },
      { title: "Works on live video", text: "It inspects boards straight from the camera feed." },
      {
        title: "What the scene shows",
        text: "Missing parts, solder bridges and shifted chips are common faults on circuit boards. The scene simulates them, so you can see how an inspection works.",
      },
    ],
    technologies: ["YOLOv7", "OpenCV"],
  },
  {
    id: "learning-agent",
    kind: "project",
    status: "New version in progress",
    title: "LLM-Powered Learning Agent",
    summary:
      "RAG architecture for precise answers from research papers. NVIDIA NeMo Guardrails for content safety and quality. Custom RAGAS metrics for response quality evaluation.",
    overview:
      "A chatbot for students, built with Python, LangChain and a RAG architecture. It gives precise, context-aware answers taken directly from research papers.",
    highlights: [
      { title: "Answers come from the papers", text: "Retrieval finds the relevant passages first, so replies stay grounded in the source." },
      { title: "It stays on topic", text: "NVIDIA NeMo Guardrails enforce strict topic compliance and keep interactions safe and appropriate." },
      { title: "Quality is measured", text: "Custom RAGAS metrics score the factual accuracy, relevance and depth of each answer." },
    ],
    technologies: ["Python", "LangChain", "NVIDIA NeMo", "Hugging Face"],
  },
  {
    id: "youtube-research-agent",
    kind: "next",
    status: "In progress",
    title: "YouTube Research Agent",
    summary:
      "Give it a topic and it researches the web, picks out what matters, and writes a video script you can sit down and record.",
    overview:
      "An agent for people who make videos. You give it a topic, it does the research, and it writes the script from the hook to the outro.",
    highlights: [
      { title: "Research comes first", text: "It searches the web for the topic before it writes a word, so the script starts from real sources." },
      { title: "A full script, not notes", text: "It writes every part of the video, ready to read out loud." },
    ],
    technologies: [],
  },
];
