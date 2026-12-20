import { useEffect, useState } from 'react';

let apiPromise = null;

function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previous === 'function') previous();
        resolve(window.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiPromise = null; // allow a retry on the next mount
        reject(new Error('Failed to load the YouTube IFrame API'));
      };
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

/** Loads the IFrame API script once and returns true when `window.YT.Player` is usable. */
export function useYouTubeApi(enabled = true) {
  const [ready, setReady] = useState(Boolean(window.YT && window.YT.Player));

  useEffect(() => {
    if (!enabled || ready) return undefined;
    let cancelled = false;
    loadYouTubeApi()
      .then(() => !cancelled && setReady(true))
      .catch((err) => console.warn(err.message));
    return () => {
      cancelled = true;
    };
  }, [enabled, ready]);

  return ready;
}
