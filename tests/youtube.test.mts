import assert from "node:assert/strict";
import test from "node:test";
import { parseSource, durationSeconds } from "../lib/course.ts";
import { importYouTube } from "../lib/youtube.ts";

test("accepts YouTube video and playlist URLs and rejects other hosts", () => {
  const video = "dQw4w9WgXcQ";
  assert.deepEqual(parseSource(`https://youtu.be/${video}`), { kind: "video", id: video });
  assert.deepEqual(parseSource(`https://www.youtube.com/watch?v=${video}&list=PL-study-course`), { kind: "playlist", id: "PL-study-course" });
  assert.equal(parseSource(`https://youtube.com.example/watch?v=${video}`), null);
  assert.equal(parseSource("https://www.youtube.com/playlist"), null);
  assert.equal(durationSeconds("P1DT2H3M4S"), 93784);
  assert.equal(durationSeconds("PT0S"), null);
});

test("imports all playlist pages, preserves repeated entries, and limits tracking", async (t) => {
  const oldKey = process.env.YOUTUBE_API_KEY;
  process.env.YOUTUBE_API_KEY = "fixture-key";
  t.after(() => {
    if (oldKey === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = oldKey;
  });
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    const endpoint = url.pathname.split("/").at(-1);
    if (endpoint === "playlists") return Response.json({ items: [{ snippet: { title: "Test course" } }] });
    if (endpoint === "playlistItems") {
      const second = url.searchParams.has("pageToken");
      return Response.json(second ? {
        items: [
          { id: "repeat", contentDetails: { videoId: "a" } },
          { id: "kids", contentDetails: { videoId: "b" } },
          { id: "removed", contentDetails: { videoId: "c" } },
        ],
      } : { items: [{ id: "first", contentDetails: { videoId: "a" } }], nextPageToken: "next" });
    }
    return Response.json({ items: url.searchParams.get("id")?.split(",").filter((id) => id !== "c").map((id) => ({
      id, snippet: { title: id, liveBroadcastContent: "none" }, contentDetails: { duration: "PT10M" },
      status: { embeddable: true, madeForKids: id === "b" },
    })) ?? [] });
  });
  const course = await importYouTube({ kind: "playlist", id: "PL-test" });
  assert.equal(course.title, "Test course");
  assert.deepEqual(course.lessons.map(({ id, duration, trackingAllowed }) => [id, duration, trackingAllowed]), [
    ["first", 600, true], ["repeat", 600, true], ["kids", 600, false], ["removed", null, false],
  ]);
});

test("validates standalone videos and shares concurrent metadata requests", async (t) => {
  const { courseMetadata } = await import("../lib/youtube.ts");
  const oldKey = process.env.YOUTUBE_API_KEY;
  process.env.YOUTUBE_API_KEY = "fixture-key";
  t.after(() => {
    if (oldKey === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = oldKey;
  });
  let requests = 0;
  t.mock.method(globalThis, "fetch", async () => {
    requests++;
    return Response.json({ items: [{
      id: "standalone1", snippet: {
        title: "One-shot lecture", liveBroadcastContent: "none",
        channelId: "UCcreator", channelTitle: "Course creator", thumbnails: { medium: { url: "https://i.ytimg.com/fixture.jpg" } },
      },
      statistics: { likeCount: "90", viewCount: "800" },
      contentDetails: { duration: "PT1H30M" }, status: { embeddable: true, madeForKids: false },
    }] });
  });
  const source = { kind: "video", id: "standalone1" } as const;
  const [first, second] = await Promise.all([courseMetadata(source), courseMetadata(source)]);
  assert.equal(requests, 1);
  assert.deepEqual(first, second);
  assert.equal(first.lessons[0]?.duration, 5400);
  assert.equal(first.lessons[0]?.channelTitle, "Course creator");
  assert.equal(first.lessons[0]?.thumbnail, "https://i.ytimg.com/fixture.jpg");
  assert.equal(first.lessons[0]?.likes, "90");
  assert.equal(first.lessons[0]?.views, "800");
});
