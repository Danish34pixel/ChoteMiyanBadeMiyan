import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { lineKey } from './CartContext.jsx';

/** Asks the server for the live price / stock of every cart line. */
export function useCartQuote(items) {
  const payload = useMemo(
    () => items.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId || null, quantity })),
    [items],
  );
  const signature = JSON.stringify(payload);
  const [state, setState] = useState({ quote: null, loading: payload.length > 0, error: null });

  useEffect(() => {
    if (!payload.length) {
      setState({ quote: null, loading: false, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    const timer = setTimeout(() => {
      apiRequest('/cart/validate', { method: 'POST', body: { items: payload }, signal: controller.signal })
        .then((response) => {
          const byKey = new Map(response.data.items.map((line) => [lineKey(line), line]));
          setState({ quote: { ...response.data, byKey }, loading: false, error: null });
        })
        .catch((error) => {
          if (error.name !== 'AbortError') setState({ quote: null, loading: false, error });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return state;
}
