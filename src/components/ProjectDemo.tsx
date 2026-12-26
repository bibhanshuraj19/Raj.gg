import GradingDemo from "@/components/demos/GradingDemo";
import GuardrailDemo from "@/components/demos/GuardrailDemo";
import InspectionDemo from "@/components/demos/InspectionDemo";
import RetrievalDemo from "@/components/demos/RetrievalDemo";
import ScriptDemo from "@/components/demos/ScriptDemo";

export default function ProjectDemo({ id }: { id: string }) {
  if (id === "ai-evaluation-bot") return <GradingDemo />;
  if (id === "rag-chatbot") return <RetrievalDemo />;
  if (id === "pcb-inspection") return <InspectionDemo />;
  if (id === "learning-agent") return <GuardrailDemo />;
  if (id === "youtube-research-agent") return <ScriptDemo />;
  return null;
}
