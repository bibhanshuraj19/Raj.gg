import Assistant from "@/components/Assistant";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-name">
        <h1>
          Bibhanshu
          <br />
          Raj
        </h1>
        <p className="body-text sm:text-lg mt-6">
          AI engineer building voice agents, retrieval systems and computer vision, from research to production.
        </p>
        <div className="flex flex-wrap gap-3 mt-8">
          <a href="#work" className="btn-primary">
            See my work
          </a>
          <a href="#contact" className="btn-secondary">
            Get in touch
          </a>
        </div>
      </div>

      <picture className="hero-garden">
        <source type="image/avif" srcSet="/garden/820.avif 820w, /garden/1572.avif 1572w" sizes="(min-width: 900px) 62vw, 100vw" />
        <img
          src="/garden/820.webp"
          srcSet="/garden/820.webp 820w, /garden/1572.webp 1572w"
          sizes="(min-width: 900px) 62vw, 100vw"
          width={1572}
          height={972}
          alt="A garden at night: raked sand in rings around three mossy stones, with two red maple leaves"
          fetchPriority="high"
        />
      </picture>

      <Assistant />
    </section>
  );
}
