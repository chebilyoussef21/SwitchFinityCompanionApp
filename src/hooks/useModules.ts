import { useState, useEffect, useCallback } from "react";
import { Device } from "../types";
import { useSwitchBoxAPI } from "./useApi";

export function useModules(pollInterval: number = 3000) {
  const api = useSwitchBoxAPI();
  const [modules, setModules] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchModules = useCallback(async () => {
    if (!api) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getModules();
      setModules(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch modules");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchModules();
    const interval = setInterval(fetchModules, pollInterval);
    return () => clearInterval(interval);
  }, [fetchModules, pollInterval]);

  return { modules, loading, error, refetch: fetchModules };
}
