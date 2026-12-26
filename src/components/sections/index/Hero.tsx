import Assistant from "@/components/Assistant";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-stage">
      <div className="hero-name">
        <h1>
          Bibhanshu
          <br />
          Raj
        </h1>
        <p className="body-text sm:text-lg mt-6">
          AI engineer building voice agents, retrieval systems and computer vision, from research to production.
        </p>
        <div className="flex flex-wrap gap-3 mt-8 pointer-events-auto w-fit">
          <a href="#work" className="btn-primary">
            See my work
          </a>
          <a href="#contact" className="btn-secondary">
            Get in touch
          </a>
        </div>
      </div>
      <Assistant />
      </div>
    </section>
  );
}
