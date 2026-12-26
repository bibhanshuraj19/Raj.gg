import "@fontsource/zen-old-mincho/latin-600.css";
import "@fontsource/zen-old-mincho/latin-700.css";
import "@fontsource/zen-kaku-gothic-new/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-500.css";
import "@fontsource/zen-kaku-gothic-new/latin-700.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { MotionConfig } from "framer-motion";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <MotionConfig reducedMotion="user">
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          key="description"
          name="description"
          content="Bibhanshu Raj, AI engineer. Building production AI systems, from voice agents to RAG pipelines."
        />
      </Head>
      <Component {...pageProps} />
    </MotionConfig>
  );
}
