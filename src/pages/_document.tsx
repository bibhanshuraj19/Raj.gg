import { Html, Head, Main, NextScript } from "next/document";

// Lets the page hide what is about to appear. If the rest of the site's code hasn't started after 4 seconds, show everything.
const MOTION = `(function(r){if(!("IntersectionObserver" in window)||!matchMedia("(prefers-reduced-motion: no-preference)").matches)return;r.classList.add("motion");setTimeout(function(){if(!r.dataset.reveals)r.classList.remove("motion")},4000)})(document.documentElement)`;

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="theme-color" content="#090909" />
        <link rel="icon" href="/favicon.ico" />
        <script dangerouslySetInnerHTML={{ __html: MOTION }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
