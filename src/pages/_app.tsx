import "@fontsource/zen-old-mincho/latin-600.css";
import "@fontsource/zen-kaku-gothic-new/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-500.css";
import "@fontsource/zen-kaku-gothic-new/latin-700.css";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useReveal, useRipplePages } from "@/lib/page";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  useReveal(router.asPath.split("#")[0]);
  useRipplePages(router);

  // Lets the styles hide what is about to be revealed, only when this script is there to reveal it.
  useEffect(() => document.documentElement.classList.add("js"), []);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          key="description"
          name="description"
          content="Bibhanshu Raj, AI engineer. Building production AI systems, from voice agents to RAG pipelines."
        />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
