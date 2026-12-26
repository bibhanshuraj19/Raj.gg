import Head from "next/head";
import Navbar from "@/components/Navbar";
import Hero from "@/components/sections/index/Hero";
import Work from "@/components/sections/index/Work";
import Projects from "@/components/sections/index/Projects";
import Stack from "@/components/sections/index/Stack";
import About from "@/components/sections/index/About";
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
        <Work />
        <Projects />
        <Stack />
        <About />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
