import { durationSeconds, type Course, type Lesson, type Source } from "./course.ts";

export class YouTubeMissing extends Error {}

type Video = {
  id: string;
  snippet?: {
    title: string;
    liveBroadcastContent?: string;
    channelId?: string;
    channelTitle?: string;
    thumbnails?: { medium?: { url: string }; default?: { url: string } };
  };
  statistics?: { likeCount?: string; viewCount?: string };
  contentDetails?: { duration: string };
  status?: { embeddable?: boolean; madeForKids?: boolean; privacyStatus?: string };
};
type PlaylistItem = { id: string; contentDetails: { videoId: string } };
type Collection<T> = { items: T[]; nextPageToken?: string };

async function fetchCollection<T>(resource: string, params: Record<string, string>) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YouTube API configuration is missing.");
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {
    headers: { "X-Goog-Api-Key": key },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (response.status === 404) throw new YouTubeMissing();
  if (!response.ok) throw new Error("YouTube API request failed.");
  return await response.json() as Collection<T>;
}

function toLesson(id: string, videoId: string, video?: Video): Lesson {
  const available = !!video?.snippet && video.status?.privacyStatus !== "private";
  const embeddable = available && video.status?.embeddable === true;
  const onDemand = video?.snippet?.liveBroadcastContent === "none";
  return {
    id, videoId,
    title: available ? video.snippet!.title : "Unavailable video",
    duration: available && onDemand ? durationSeconds(video.contentDetails?.duration) : null,
    embeddable,
    trackingAllowed: embeddable && onDemand && video.status?.madeForKids === false,
    ...(available ? {
      channelId: video.snippet?.channelId,
      channelTitle: video.snippet?.channelTitle,
      thumbnail: video.snippet?.thumbnails?.medium?.url ?? video.snippet?.thumbnails?.default?.url,
      likes: video.statistics?.likeCount,
      views: video.statistics?.viewCount,
    } : {}),
  };
}

export async function importYouTube(source: Source): Promise<Pick<Course, "title" | "lessons">> {
  async function videos(ids: string[]) {
    return (await fetchCollection<Video>("videos", { part: "snippet,contentDetails,status,statistics", id: ids.join(",") })).items;
  }

  if (source.kind === "video") {
    const [video] = await videos([source.id]);
    if (!video?.snippet || video.status?.privacyStatus === "private") throw new YouTubeMissing();
    return { title: video.snippet.title, lessons: [toLesson(source.id, source.id, video)] };
  }

  const { items: [playlist] } = await fetchCollection<{ snippet: { title: string } }>("playlists", {
    part: "snippet", id: source.id,
  });
  if (!playlist) throw new YouTubeMissing();

  const lessons: Lesson[] = [];
  let pageToken = "";
  do {
    const page = await fetchCollection<PlaylistItem>("playlistItems", {
      part: "contentDetails", playlistId: source.id, maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    const ids = [...new Set(page.items.map((item) => item.contentDetails.videoId))];
    const byId = new Map((ids.length ? await videos(ids) : []).map((video) => [video.id, video]));
    for (const item of page.items) {
      const videoId = item.contentDetails.videoId;
      lessons.push(toLesson(item.id, videoId, byId.get(videoId)));
    }
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);
  return { title: playlist.snippet.title, lessons };
}

const metadataCache = new Map<string, { expires: number; data: Promise<Pick<Course, "title" | "lessons">> }>();

export function courseMetadata(source: Source) {
  const key = `${source.kind}:${source.id}`;
  const now = Date.now();
  const cached = metadataCache.get(key);
  if (cached && cached.expires > now) return cached.data;

  for (const [id, entry] of metadataCache) {
    if (entry.expires <= now) metadataCache.delete(id);
  }
  if (metadataCache.size >= 128) {
    const oldest = metadataCache.keys().next().value;
    if (oldest) metadataCache.delete(oldest);
  }
  const data = importYouTube(source).catch((error: unknown) => {
    if (metadataCache.get(key)?.data === data) metadataCache.delete(key);
    throw error;
  });
  metadataCache.set(key, { expires: now + 15 * 60 * 1000, data });
  return data;
}
