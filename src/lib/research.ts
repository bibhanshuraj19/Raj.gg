export interface Chapter {
  start: number;
  title: string;
}
export interface Video {
  id: string;
  title: string;
  channel: string;
  published: string;
  /** Seconds. Missing when it isn't known. */
  duration?: number;
  description?: string;
  tags?: string[];
  chapters: Chapter[];
}
export interface RankedVideo extends Video {
  /** 0 to 1, only used to order and size things. */
  match: number;
  topic: string;
  matchedChapters: number[];
}

const STOP = new Set(
  `a an and are as at be by can do does for from how in into is it its of on or that the this to was what when where which who why will with you your i we my our me vs via
  about all best beginner beginners chapter clearly complete course deep dive easy ending episode explain explained explaining explanation extra free full going guide intro introduction
  learn lecture lesson let made make minute minutes motivating new next note outro overview part recap simple simply spelled step summary talk tutorial tutorials understand understanding
  up use used using version video videos watch work works youtube http https www com one two three first second out not no more just every thing things everything conclusion conclusions
  started getting get here has have really layout premise super quick stuff add build scratch code learning machine deep model ai real world
  word text behind beyond inside between after before over under without within need based better vs great good size back both going very much many used using really actually ultimate top tips ever`.split(/\s+/)
);

/** Words, lower-cased, with simple plurals folded together. */
export function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? []).map((w) =>
    w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w
  );
}

/** Reads "12:34 Title" lines, the way YouTube finds chapters in a description. */
export function parseChapters(description: string): Chapter[] {
  const found: Chapter[] = [];
  for (const line of description.split("\n")) {
    const m = line.match(/^\W*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\W+(.{2,})$/);
    if (m) found.push({ start: +(m[1] ?? 0) * 3600 + +m[2] * 60 + +m[3], title: m[4].trim() });
  }
  return found.length >= 3 && found[0].start === 0 ? found : [];
}

export function clock(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(Math.floor(s % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

const MAX_TOPICS = 4;
export const OTHER = "General";

/**
 * Orders videos by how well they match the query, and groups them by the
 * subjects they share. `videos` should arrive in YouTube's own order.
 */
export function rank(videos: Video[], query: string): RankedVideo[] {
  const asked = [...new Set(words(query))].filter((w) => !STOP.has(w));
  const terms = asked.length ? asked : [...new Set(words(query))];

  const scored = videos.map((v, i) => {
    const title = new Set(words(v.title));
    const tags = new Set(words((v.tags ?? []).join(" ")));
    const body = new Set(words(v.description ?? ""));
    const chapterWords = v.chapters.map((c) => new Set(words(c.title)));
    const matchedChapters = v.chapters.flatMap((c, n) => (terms.some((t) => chapterWords[n].has(t)) ? [n] : []));
    const hit = terms.reduce(
      (n, t) =>
        n + (title.has(t) ? 3 : 0) + (chapterWords.some((c) => c.has(t)) ? 2 : 0) + (tags.has(t) ? 1 : 0) + (body.has(t) ? 1 : 0),
      0
    );
    return { v, matchedChapters, score: hit / Math.max(1, terms.length) + 4 * (1 - i / Math.max(1, videos.length)) };
  });

  // Candidate subjects: words and word pairs that at least two videos share.
  const skip = (w: string) => STOP.has(w) || terms.includes(w) || w.length < 3 || /^\d+$/.test(w);
  const labels = new Map<string, Map<string, number>>();
  const uses = videos.map((v) => {
    const weight = new Map<string, number>();
    const read = (text: string, w: number) => {
      const raw = text.match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? [];
      const norm = words(text);
      norm.forEach((a, i) => {
        if (skip(a)) return;
        const note = (key: string, label: string, amount: number) => {
          weight.set(key, (weight.get(key) ?? 0) + amount);
          const seen = labels.get(key) ?? labels.set(key, new Map()).get(key)!;
          seen.set(label, (seen.get(label) ?? 0) + 1);
        };
        note(a, raw[i], w);
        const b = norm[i + 1];
        if (b && !skip(b)) note(`${a} ${b}`, `${raw[i]} ${raw[i + 1]}`, w * 1.6);
      });
    };
    read(v.title, 3);
    v.chapters.forEach((c) => read(c.title, 1));
    (v.tags ?? []).slice(0, 12).forEach((t) => read(t, 0.7));
    return weight;
  });

  // Pick subjects one at a time, each time taking the one that describes the
  // most videos better than the subjects picked so far.
  const topics: string[] = [];
  const covered = videos.map(() => 0);
  while (topics.length < MAX_TOPICS) {
    let best = "";
    let top = 1.9;
    for (const key of labels.keys()) {
      if (topics.some((t) => t.split(" ").some((p) => key.split(" ").includes(p)))) continue;
      const members = uses.flatMap((u, i) => (u.has(key) ? [i] : []));
      // A subject nearly every video shares doesn't separate anything.
      if (members.length < 2 || members.length > Math.max(3, videos.length * 0.65)) continue;
      const gain = members.reduce((n, i) => n + Math.max(0, Math.min(5, uses[i].get(key)!) - covered[i]), 0);
      if (gain > top) {
        top = gain;
        best = key;
      }
    }
    if (!best) break;
    topics.push(best);
    uses.forEach((u, i) => (covered[i] = Math.max(covered[i], Math.min(5, u.get(best) ?? 0))));
  }

  const nameOf = (key: string) => {
    const label = [...labels.get(key)!].sort((a, b) => b[1] - a[1])[0][0];
    return label[0].toUpperCase() + label.slice(1);
  };
  const top = Math.max(...scored.map((s) => s.score), 1);

  return scored
    .map(({ v, matchedChapters, score }, i) => {
      const mine = topics.filter((t) => uses[i].has(t)).sort((a, b) => uses[i].get(b)! - uses[i].get(a)!)[0];
      return { ...v, matchedChapters, match: score / top, topic: mine ? nameOf(mine) : OTHER };
    })
    .sort((a, b) => b.match - a.match);
}
