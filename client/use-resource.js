import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useResource(path) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal }).then(
      (data) => setResult({ path, data }),
      (error) => {
        if (!controller.signal.aborted) setResult({ path, error });
      },
    );
    return () => controller.abort();
  }, [path]);
  return result?.path === path ? result : { loading: true };
}
