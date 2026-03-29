import { useState, useEffect, useCallback } from "react";
import {
  getPrinterStatus,
  getConsumables,
  getUsage,
  getMedia,
} from "../lib/commands";
import type {
  PrinterStatus,
  ConsumablesData,
  UsageData,
  MediaData,
} from "../lib/types";
import { REFRESH_INTERVAL } from "../lib/constants";

export function usePrinterStatus() {
  const [status, setStatus] = useState<PrinterStatus | null>(null);
  const [consumables, setConsumables] = useState<ConsumablesData | null>(null);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [media, setMedia] = useState<MediaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, c, u, m] = await Promise.allSettled([
        getPrinterStatus(),
        getConsumables(),
        getUsage(),
        getMedia(),
      ]);

      if (s.status === "fulfilled") setStatus(s.value);
      else setError(s.reason?.toString() ?? "Failed to get status");

      if (c.status === "fulfilled") setConsumables(c.value);
      if (u.status === "fulfilled") setUsage(u.value);
      if (m.status === "fulfilled") setMedia(m.value);

      setLoading(false);
    } catch (e) {
      setError(String(e));
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refresh]);

  return { status, consumables, usage, media, loading, error, refresh };
}
