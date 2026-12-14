import { useCallback, useEffect, useRef, useState } from "react";
import api from "./api";

// Minimal data hook: const { data, loading, error, reload, setData } = useFetch(url)
// Pass null as url to skip.
export default function useFetch(url, { initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!!url);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      if (!url) return;
      const n = ++seq.current;
      if (!quiet) setLoading(true);
      try {
        const res = await api.get(url);
        if (n === seq.current) {
          setData(res.data);
          setError(null);
        }
      } catch (e) {
        if (n === seq.current) setError(e);
      } finally {
        if (n === seq.current) setLoading(false);
      }
    },
    [url]
  );

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, loading, error, reload: load };
}
