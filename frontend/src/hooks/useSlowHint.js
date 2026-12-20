import { useEffect, useState } from 'react';

/** True once `active` has been true for `delay` ms. Used to explain slow first requests. */
export function useSlowHint(active, delay = 6000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) {
      setSlow(false);
      return undefined;
    }
    const id = setTimeout(() => setSlow(true), delay);
    return () => clearTimeout(id);
  }, [active, delay]);
  return slow;
}