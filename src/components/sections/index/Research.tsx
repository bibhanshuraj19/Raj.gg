import Link from "next/link";
import ResearchTool from "@/components/ResearchTool";

export default function Research() {
  return (
    <section id="research" className="max-w-6xl w-full mx-auto px-6 sm:px-8 py-20">
      <div className="separator mb-20" />
      <h2 className="section-title">Video Research Timeline</h2>
      <p className="section-lead mb-10">
        Pick a topic and see the YouTube videos worth watching, lined up by date, subject and how well they match. Tap a
        chapter to jump straight to it.
      </p>
      <ResearchTool />
      <Link href="/research" className="link inline-block py-1 mt-8">
        Open it on its own page
      </Link>
    </section>
  );
}
