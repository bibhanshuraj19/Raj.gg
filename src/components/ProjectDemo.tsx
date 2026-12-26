import GradingDemo from "@/components/demos/GradingDemo";
import GuardrailDemo from "@/components/demos/GuardrailDemo";
import RetrievalDemo from "@/components/demos/RetrievalDemo";

export default function ProjectDemo({ id }: { id: string }) {
  if (id === "ai-evaluation-bot") return <GradingDemo />;
  if (id === "rag-chatbot") return <RetrievalDemo />;
  if (id === "learning-agent") return <GuardrailDemo />;
  return null;
}
