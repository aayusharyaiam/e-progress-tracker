export type Source = { kind: "video" | "playlist"; id: string };

export type Lesson = {
  id: string;
  videoId: string;
  title: string;
  duration: number | null;
  embeddable: boolean;
  trackingAllowed: boolean;
};

export type Course = {
  id: string;
  sourceId: string;
  kind: Source["kind"];
  title: string;
  lessons: Lesson[];
};

export function parseSource(input: string): Source | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
  const short = url.hostname === "youtu.be";
  if (!short && !["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) return null;
  const [, first, second] = url.pathname.split("/");
  const playlist = url.searchParams.get("list");
  if (!short && !["playlist", "watch", "shorts", "live", "embed"].includes(first)) return null;
  if (playlist && /^[\w-]{2,128}$/.test(playlist) && !/^(RD|UL)/.test(playlist) && playlist !== "WL") {
    return { kind: "playlist", id: playlist };
  }
  const id = short ? first : first === "watch" ? url.searchParams.get("v") : second;
  return id && /^[\w-]{11}$/.test(id) ? { kind: "video", id } : null;
}

export function durationSeconds(value?: string): number | null {
  const parts = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value ?? "");
  if (!parts) return null;
  const [, days = "0", hours = "0", minutes = "0", seconds = "0"] = parts;
  const total = Number(days) * 86400 + Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}
