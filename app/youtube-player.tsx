"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Lesson } from "../lib/course.mts";

type Player = { getCurrentTime(): number; destroy(): void };
type PlayerApi = {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    playerVars: { origin: string; start: number; playsinline: number };
    events: { onStateChange(event: { target: Player; data: number }): void; onError(): void };
  }) => Player;
};
type PlayerWindow = Window & { YT?: PlayerApi; onYouTubeIframeAPIReady?: () => void };

let loading: Promise<PlayerApi> | undefined;

function loadApi() {
  const browser = window as PlayerWindow;
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  loading ??= new Promise<PlayerApi>((resolve, reject) => {
    const script = document.createElement("script");
    const previous = browser.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(fail, 15_000);
    function fail() {
      window.clearTimeout(timer);
      browser.onYouTubeIframeAPIReady = previous;
      script.remove();
      reject(new Error("YouTube player failed to load."));
    }
    browser.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer);
      browser.onYouTubeIframeAPIReady = previous;
      if (browser.YT?.Player) resolve(browser.YT);
      else reject(new Error("YouTube player is unavailable."));
      previous?.();
    };
    script.onerror = fail;
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export function YouTubePlayer({ lesson, position, save }: {
  lesson: Lesson;
  position: number;
  save(seconds: number, completed: boolean, immediate: boolean): void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const startingPosition = useRef(position);
  const [failed, setFailed] = useState(false);
  const notify = useEffectEvent(save);

  useEffect(() => {
    if (!lesson.embeddable) return;
    const host = container.current;
    if (!host) return;
    const element = document.createElement("div");
    host.append(element);
    let player: Player | undefined;
    let playing = false;
    let played = false;
    let dirty = false;
    let disposed = false;
    function flush(completed = false, immediate = false) {
      if (!lesson.trackingAllowed || !played || !player || (!dirty && !completed)) return;
      const seconds = player.getCurrentTime();
      if (!Number.isFinite(seconds) || seconds < 0) return;
      dirty = false;
      notify(Math.floor(seconds), completed, immediate);
    }
    void loadApi().then((api) => {
      if (disposed) return;
      player = new api.Player(element, {
        videoId: lesson.videoId,
        width: "100%",
        height: "100%",
        playerVars: { origin: location.origin, start: startingPosition.current, playsinline: 1 },
        events: {
          onStateChange({ data }) {
            playing = data === 1;
            if (playing) {
              played = true;
              dirty = true;
            }
            if (data === 0 || data === 2) {
              if (played) dirty = true;
              flush(data === 0);
            }
          },
          onError() { setFailed(true); },
        },
      });
    }).catch(() => { if (!disposed) setFailed(true); });
    const timer = window.setInterval(() => {
      if (playing) {
        dirty = true;
        flush();
      }
    }, 5000);
    const leave = () => {
      if (playing) dirty = true;
      flush(false, true);
    };
    const hidden = () => { if (document.visibilityState === "hidden") leave(); };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      leave();
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hidden);
      player?.destroy();
      element.remove();
    };
  }, [lesson.embeddable, lesson.trackingAllowed, lesson.videoId]);

  return (
    <div>
      <div ref={container} hidden={failed || !lesson.embeddable} className="aspect-video overflow-hidden rounded-xl bg-slate-950" />
      {(failed || !lesson.embeddable) && <p className="p-4 text-slate-700">Embedded playback is unavailable for this video.</p>}
      <a className="mt-3 inline-block text-sm font-semibold text-indigo-700" href={`https://www.youtube.com/watch?v=${lesson.videoId}`} target="_blank" rel="noreferrer">Open on YouTube</a>
    </div>
  );
}
