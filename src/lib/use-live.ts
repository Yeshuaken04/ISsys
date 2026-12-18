"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OverviewPayload } from "./types";

export const LIVE_EVENT = "is:data-changed";

/**
 * Polls the IS SYSTEM overview snapshot. Keeps the last good snapshot when the
 * resort's satellite link drops, so dashboards never blank out at high tide.
 */
export function useLiveOverview(initial: OverviewPayload, pollMs = 45000) {
  const [data, setData] = useState<OverviewPayload>(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState(initial.generatedAt);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (!res.ok) throw new Error(`overview ${res.status}`);
      const json = (await res.json()) as OverviewPayload;
      if (alive.current) {
        setData(json);
        setLastSync(json.generatedAt);
      }
    } catch {
      /* keep the last snapshot — offline-tolerant by design */
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!pollMs) return;
    const id = window.setInterval(() => void refresh(), pollMs);
    // Any component that changes data (manual punch, gate scan…) can ask
    // every live view to re-sync: window.dispatchEvent(new Event(LIVE_EVENT)).
    const onChange = () => void refresh();
    window.addEventListener(LIVE_EVENT, onChange);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(LIVE_EVENT, onChange);
    };
  }, [refresh, pollMs]);

  return { data, setData, refresh, refreshing, lastSync };
}

/** Shared helper: does [start, end) overlap the hour block [from, to)? */
export function overlapHours(
  start: string,
  end: string,
  from: number,
  to: number,
): number {
  const toH = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h + m / 60;
  };
  const s = toH(start);
  let e = toH(end);
  if (e <= s) e += 24;
  const a = Math.max(s, from);
  const b = Math.min(e, to);
  return Math.max(0, b - a);
}
