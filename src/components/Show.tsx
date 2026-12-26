import { ReactNode } from "react";
import ProjectDemo from "@/components/ProjectDemo";

/**
 * A project on its own stage: the scene fills the width of the page, and the words and
 * controls stand beside its subject. On a phone they follow each other instead.
 */
export default function Show({ id, flip = false, children }: { id: string; flip?: boolean; children: ReactNode }) {
  return (
    <article className={flip ? "show show-flip" : "show"}>
      <div className="show-text">{children}</div>
      <ProjectDemo id={id} />
    </article>
  );
}
