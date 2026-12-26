import Head from "next/head";
import Link from "next/link";
import ResearchTool from "@/components/ResearchTool";

const HOW = [
  ["Match", "Checks your words against each title, chapter, tag and description, then blends that with YouTube’s own order."],
  ["Subjects", "Finds the words and phrases that several videos share, and groups the videos around them."],
  ["Chapters", "Reads the timestamps creators put in their descriptions, so you can start at the part you need."],
];

export default function ResearchPage() {
  return (
    <>
      <Head>
        <title>Video Research Timeline by Bibhanshu Raj</title>
        <meta
          key="description"
          name="description"
          content="Search a topic and see YouTube videos lined up by date, subject and how well they match."
        />
      </Head>
      <main id="main" className="max-w-6xl w-full mx-auto px-6 sm:px-8 pt-8 pb-20">
        <Link href="/#research" className="link inline-block py-2">
          Back to portfolio
        </Link>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] mt-10 mb-4">Video Research Timeline</h1>
        <p className="body-text sm:text-lg mb-10">
          See the YouTube videos worth watching on a topic, lined up by date, subject and how well they match.
        </p>
        <ResearchTool syncUrl />
        <h2 className="section-title mt-24 mb-8">How it works</h2>
        <dl>
          {HOW.map(([t, d]) => (
            <div key={t} className="grid grid-cols-1 lg:grid-cols-2 gap-2 lg:gap-16 py-7 border-t border-[var(--border)]">
              <dt className="text-xl font-semibold tracking-tight">{t}</dt>
              <dd className="body-text">{d}</dd>
            </div>
          ))}
        </dl>
      </main>
    </>
  );
}
