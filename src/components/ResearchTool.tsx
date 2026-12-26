import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Play } from "lucide-react";
import { EXAMPLE_QUERY, EXAMPLE_VIDEOS } from "@/data/exampleSearch";
import { clock, OTHER, rank, RankedVideo, Video } from "@/lib/research";

// Set in next.config.mjs when YOUTUBE_API_KEY exists.
const LIVE = !!process.env.HAS_YOUTUBE;
const IDEAS = ["Voice agents", "Retrieval augmented generation", "Diffusion models"];

type Order = "match" | "date" | "topic";
const ORDERS: { id: Order; label: string }[] = [
  { id: "match", label: "Best match" },
  { id: "date", label: "Timeline" },
  { id: "topic", label: "Topics" },
];

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const when = (d: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d));

/** Videos placed by date (across), subject (down) and match (size). */
function VideoMap({ videos, picked, onPick }: { videos: RankedVideo[]; picked: string; onPick: (id: string) => void }) {
  const { lanes, ticks, place } = useMemo(() => {
    const times = videos.map((v) => +new Date(v.published));
    const min = Math.min(...times);
    const max = Math.max(...times);
    const span = Math.max(max - min, 1000 * 3600 * 24 * 30);
    const at = (t: number) => 6 + ((t - min) / span) * 88;

    const names = [...new Set(videos.map((v) => v.topic))].sort((a, b) => +(a === OTHER) - +(b === OTHER));
    const lanes = names.map((name) => ({
      name,
      videos: videos.filter((v) => v.topic === name).sort((a, b) => +new Date(a.published) - +new Date(b.published)),
    }));
    const place = new Map<string, { x: number; y: number }>();
    lanes.forEach((lane) => {
      let last = -99;
      let row = 0;
      lane.videos.forEach((v) => {
        const x = at(+new Date(v.published));
        row = x - last < 11 ? (row + 1) % 3 : 0;
        last = x;
        place.set(v.id, { x, y: [0, 20, -20][row] });
      });
    });

    const years: { x: number; label: string }[] = [];
    const from = new Date(min).getUTCFullYear() + 1;
    const to = new Date(max).getUTCFullYear();
    const step = Math.max(1, Math.ceil((to - from + 1) / 6));
    for (let y = from; y <= to; y += step) years.push({ x: at(Date.UTC(y, 0, 1)), label: String(y) });
    const ticks =
      years.length > 1
        ? years
        : [
            { x: 6, label: when(new Date(min).toISOString()) },
            { x: 94, label: when(new Date(min + span).toISOString()) },
          ];
    return { lanes, ticks, place };
  }, [videos]);

  const order = new Map(videos.map((v, i) => [v.id, i]));

  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-0 md:left-40">
        {ticks.map((t) => (
          <span key={t.label} className="absolute top-0 bottom-0 w-px bg-[var(--border)]" style={{ left: `${t.x}%` }} />
        ))}
      </div>
      {lanes.map((lane) => (
        <div key={lane.name} className="relative md:flex md:items-center pt-3 md:pt-0">
          <p className="relative md:w-40 md:pr-4 text-sm md:text-base md:font-medium truncate text-[var(--text-secondary)]">
            {lane.name}
          </p>
          <div className="relative flex-1 h-[84px] md:h-[96px]">
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-[var(--border-hover)]" />
            {lane.videos.map((v) => {
              const p = place.get(v.id)!;
              const size = Math.round(34 + v.match ** 2 * 22);
              const on = v.id === picked;
              return (
                <motion.button
                  key={v.id}
                  type="button"
                  title={v.title}
                  aria-label={`${v.title}, ${when(v.published)}`}
                  aria-pressed={on}
                  onClick={() => onPick(v.id)}
                  className="map-dot"
                  initial={{ left: "50%", opacity: 0, scale: 0.4 }}
                  animate={{ left: `${p.x}%`, opacity: 1, scale: on ? 1.15 : 1 }}
                  transition={{ type: "spring", stiffness: 90, damping: 16, delay: on ? 0 : Math.min(order.get(v.id)! * 0.05, 0.8) }}
                  style={{ width: size, height: size, top: `calc(50% + ${p.y}px)`, x: "-50%", y: "-50%", zIndex: on ? 5 : 1 }}
                >
                  <img src={thumb(v.id)} alt="" width={size} height={size} draggable={false} />
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}
      <div aria-hidden className="relative h-6 md:ml-40 mt-1 text-xs tabular-nums text-[var(--text-muted)]">
        {ticks.map((t) => (
          <span key={t.label} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.max(7, Math.min(93, t.x))}%` }}>
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Player({ video }: { video: RankedVideo }) {
  const [start, setStart] = useState<number | null>(null);

  return (
    <div>
      <div className="relative aspect-video rounded-lg overflow-hidden bg-[var(--bg-hover)]">
        {start === null ? (
          <button type="button" onClick={() => setStart(0)} className="group absolute inset-0 w-full" aria-label={`Play ${video.title}`}>
            <img src={thumb(video.id)} alt="" width={640} height={360} className="w-full h-full object-cover" />
            <span className="absolute inset-0 grid place-items-center">
              <span className="w-16 h-16 rounded-full grid place-items-center bg-[var(--accent)] text-[#0a0a0a] transition-transform duration-200 group-hover:scale-110">
                <Play aria-hidden className="w-6 h-6 fill-current translate-x-0.5" />
              </span>
            </span>
          </button>
        ) : (
          <iframe
            key={start}
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&start=${start}`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>
      <h3 className="text-xl font-semibold tracking-tight leading-snug mt-4">{video.title}</h3>
      <p className="text-sm mt-1.5 text-[var(--text-muted)]">
        {video.channel}, {when(video.published)}
        {video.duration ? `, ${clock(video.duration)}` : ""}.{" "}
        <a className="link" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">
          Open on YouTube
        </a>
      </p>

      {video.chapters.length > 0 && (
        <ol className="mt-5 max-h-[300px] overflow-y-auto border-t border-[var(--border)]" aria-label="Chapters" tabIndex={0}>
          {video.chapters.map((c, i) => (
            <li key={c.start}>
              <button
                type="button"
                onClick={() => setStart(c.start)}
                className={`w-full grid grid-cols-[4.25rem_1fr] text-left text-[15px] py-2 border-b border-[var(--border)] transition-colors duration-200 hover:text-[var(--accent)] ${
                  start === c.start && start !== null
                    ? "text-[var(--accent)]"
                    : video.matchedChapters.includes(i)
                      ? "text-[var(--text-primary)] font-medium"
                      : "text-[var(--text-secondary)]"
                }`}
              >
                <span className="tabular-nums">{clock(c.start)}</span>
                <span>{c.title}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Search a topic on YouTube and see the results by match, date and subject. */
export default function ResearchTool({ syncUrl = false }: { syncUrl?: boolean }) {
  const [query, setQuery] = useState(EXAMPLE_QUERY);
  const [videos, setVideos] = useState<Video[]>(EXAMPLE_VIDEOS);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order>("match");
  const ranked = useMemo(() => rank(videos, query), [videos, query]);
  const [picked, setPicked] = useState("");
  const run = useRef(0);
  const player = useRef<HTMLDivElement>(null);

  const search = async (text: string) => {
    const q = text.trim();
    if (!q) return;
    const id = ++run.current;
    setDraft(q);
    setBusy(q);
    setError("");
    try {
      const r = await fetch(`/api/research?q=${encodeURIComponent(q.toLowerCase())}`);
      const data = await r.json();
      if (run.current !== id) return;
      if (!r.ok) throw new Error(data.error);
      if (!data.videos.length) {
        setError(`No videos found for “${q}”. Try fewer or broader words.`);
      } else {
        setQuery(q);
        setVideos(data.videos);
        setPicked("");
        if (syncUrl) window.history.replaceState(window.history.state, "", `?q=${encodeURIComponent(q)}`);
      }
    } catch (e) {
      if (run.current !== id) return;
      setError(e instanceof Error && e.message && !(e instanceof SyntaxError) && !(e instanceof TypeError) ? e.message : "The search didn’t go through. Check your connection and try again.");
    }
    if (run.current === id) setBusy("");
  };

  useEffect(() => {
    const q = syncUrl && LIVE ? new URLSearchParams(window.location.search).get("q") : null;
    if (q) search(q.slice(0, 80));
    return () => {
      run.current++;
    };
    // Only on first load: later searches write the address, they don't read it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = ranked.find((v) => v.id === picked) ?? ranked[0];
  const listed = useMemo(() => {
    if (order === "date") return [...ranked].sort((a, b) => +new Date(a.published) - +new Date(b.published));
    if (order === "topic")
      return [...ranked].sort((a, b) => +(a.topic === OTHER) - +(b.topic === OTHER) || a.topic.localeCompare(b.topic) || b.match - a.match);
    return ranked;
  }, [ranked, order]);

  const pick = (id: string, scroll = false) => {
    setPicked(id);
    if (scroll && window.innerWidth < 1024) player.current?.scrollIntoView({ block: "start" });
  };

  const groupOf = (v: RankedVideo) =>
    order === "date" ? String(new Date(v.published).getUTCFullYear()) : order === "topic" ? v.topic : "";

  return (
    <div>
      {LIVE ? (
        <>
          <form
            className="ask-bar max-w-xl"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              search(draft);
            }}
          >
            <input
              name="topic"
              value={draft}
              maxLength={80}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search a topic, like voice agents…"
              aria-label="Topic to research"
              autoComplete="off"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent px-5 h-14 text-lg outline-none placeholder:text-[var(--text-muted)]"
            />
            <button type="submit" className="icon-btn icon-btn-main mr-1" aria-label="Search">
              <ArrowUp aria-hidden className="w-[18px] h-[18px]" />
            </button>
          </form>
          <div className="flex flex-wrap gap-2 mt-4">
            {IDEAS.map((i) => (
              <button key={i} type="button" className="pill" onClick={() => search(i)}>
                {i}
              </button>
            ))}
          </div>
        </>
      ) : null}

      <p className="mt-8 mb-6 text-lg" aria-live="polite">
        {busy ? (
          <span className="text-[var(--accent)]">Searching YouTube for “{busy}”…</span>
        ) : error ? (
          error
        ) : (
          <>
            <span className="text-[var(--text-muted)]">{videos === EXAMPLE_VIDEOS ? "Example search: " : "Results for "}</span>
            <span className="font-semibold">{query}</span>
            <span className="text-[var(--text-muted)]">. Bigger means a closer match.</span>
          </>
        )}
      </p>

      <div className="transition-opacity duration-300" style={{ opacity: busy ? 0.35 : 1 }}>
        <VideoMap key={videos[0].id + query} videos={ranked} picked={current.id} onPick={(id) => pick(id)} />

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 mt-12 items-start">
          <div ref={player} className="scroll-mt-20 min-w-0">
            <Player key={current.id} video={current} />
          </div>
          <div className="min-w-0">
            <div role="group" aria-label="Arrange videos by" className="flex flex-wrap gap-2 mb-4">
              {ORDERS.map((o) => (
                <button key={o.id} type="button" className="pill" aria-pressed={order === o.id} onClick={() => setOrder(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
            <ul className="lg:max-h-[620px] lg:overflow-y-auto">
              {listed.map((v, i) => {
                const group = groupOf(v);
                const hit = v.chapters[v.matchedChapters[0]];
                return (
                  <motion.li key={v.id} layout="position" transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
                    {group && (i === 0 || groupOf(listed[i - 1]) !== group) && (
                      <p className="text-lg font-semibold pt-5 pb-1">{group}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => pick(v.id, true)}
                      aria-current={v.id === current.id ? "true" : undefined}
                      className="video-row"
                    >
                      <img src={thumb(v.id)} alt="" width={112} height={63} loading="lazy" />
                      <span className="min-w-0">
                        <span className="line-clamp-2 leading-snug font-medium">{v.title}</span>
                        <span className="block text-sm mt-0.5 text-[var(--text-muted)] truncate">
                          {v.channel}, {when(v.published)}
                        </span>
                        {hit && order === "match" && (
                          <span className="block text-sm truncate text-[var(--text-secondary)]">
                            {clock(hit.start)} {hit.title}
                          </span>
                        )}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
