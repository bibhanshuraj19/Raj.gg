import Assistant from "@/components/Assistant";

export default function Hero() {
  return (
    <section className="max-w-6xl w-full mx-auto px-6 sm:px-8 pt-24 md:pt-28 pb-16 md:min-h-[100svh] grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-6 md:gap-10 items-center">
      <div>
        <h1 className="text-[clamp(3.25rem,8.5vw,6.5rem)] font-semibold tracking-[-0.045em] leading-[0.92] mb-7">
          Bibhanshu
          <br />
          Raj
        </h1>
        <p className="text-lg leading-relaxed max-w-lg mb-9" style={{ color: "var(--text-secondary)" }}>
          AI engineer building intelligent systems, from voice agents and RAG pipelines to production ML
          infrastructure. Turning research into products.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a href="#projects" className="btn-primary">
            View projects
          </a>
          <a href="#contact" className="btn-secondary">
            Get in touch
          </a>
        </div>
      </div>
      <Assistant />
    </section>
  );
}
