import type { NextApiRequest, NextApiResponse } from "next";
import { parseChapters, Video } from "@/lib/research";

type Reply = { videos: Video[] } | { error: string };

interface Item {
  id: string;
  snippet: { title: string; channelTitle: string; publishedAt: string; description: string; tags?: string[] };
  contentDetails: { duration?: string };
}

const API = "https://www.googleapis.com/youtube/v3";

const seconds = (iso = "") => {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  return m ? +(m[1] ?? 0) * 86400 + +(m[2] ?? 0) * 3600 + +(m[3] ?? 0) * 60 + +(m[4] ?? 0) : 0;
};

/**
 * GET /api/research?q=topic
 * Needs YOUTUBE_API_KEY. Google allows about 100 searches a day by default, so
 * each topic is cached for a day.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<Reply>) {
  if (req.method !== "GET") return res.setHeader("Allow", "GET").status(405).json({ error: "Use GET." });

  const q = String(req.query.q ?? "").trim().replace(/\s+/g, " ");
  if (q.length < 2 || q.length > 80) return res.status(400).json({ error: "Type a topic between 2 and 80 characters." });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: "Live search isn’t switched on for this site yet." });

  const get = async (path: string, params: Record<string, string>) => {
    const r = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
      headers: { "X-Goog-Api-Key": key },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "quota" : `YouTube ${r.status}`);
    return r.json();
  };

  try {
    const search = await get("search", {
      part: "id",
      type: "video",
      q,
      order: "relevance",
      maxResults: "24",
      safeSearch: "strict",
      videoEmbeddable: "true",
    });
    const ids: string[] = (search.items ?? []).map((i: { id: { videoId: string } }) => i.id.videoId);
    if (!ids.length) return res.setHeader("Cache-Control", "s-maxage=86400").status(200).json({ videos: [] });

    const details = await get("videos", { part: "snippet,contentDetails", id: ids.join(",") });
    const byId = new Map((details.items as Item[]).map((i) => [i.id, i]));
    const videos = ids.flatMap((id): Video[] => {
      const v = byId.get(id);
      if (!v) return [];
      return [
        {
          id,
          title: v.snippet.title,
          channel: v.snippet.channelTitle,
          published: v.snippet.publishedAt,
          duration: seconds(v.contentDetails.duration) || undefined,
          description: v.snippet.description.slice(0, 400),
          tags: v.snippet.tags?.slice(0, 12),
          chapters: parseChapters(v.snippet.description),
        },
      ];
    });
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=86400");
    return res.status(200).json({ videos });
  } catch (e) {
    const quota = e instanceof Error && e.message === "quota";
    console.error("research:", e instanceof Error ? e.message : e);
    return res
      .status(quota ? 429 : 502)
      .json({ error: quota ? "YouTube isn’t accepting more searches right now. Try again tomorrow." : "YouTube didn’t answer. Try again in a moment." });
  }
}
