import Head from "next/head";
import Navbar from "@/components/Navbar";
import Hero from "@/components/sections/index/Hero";
import Brother from "@/components/sections/index/Brother";
import About from "@/components/sections/index/About";
import Voice from "@/components/sections/index/Voice";
import Research from "@/components/sections/index/Research";
import Projects from "@/components/sections/index/Projects";
import Skills from "@/components/sections/index/Skills";
import Experience from "@/components/sections/index/Experience";
import Education from "@/components/sections/index/Education";
import Contact from "@/components/sections/index/Contact";
import Footer from "@/components/sections/index/Footer";

export default function IndexPage() {
  return (
    <div id="top" className="relative min-h-screen" style={{ background: "var(--bg)" }}>
      <Head>
        <title>Bibhanshu Raj, AI engineer</title>
        <meta property="og:title" content="Bibhanshu Raj, AI engineer" />
        <meta property="og:description" content="Voice agents, RAG pipelines and production ML. Ask the site’s assistant about my work." />
        <meta property="og:url" content="https://raj-gg.vercel.app" />
        <meta property="og:type" content="website" />
      </Head>
      <Navbar />
      <main id="main">
        <Hero />
        <Voice />
        <Research />
        <Projects />
        <Brother />
        <About />
        <Skills />
        <Experience />
        <Education />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
