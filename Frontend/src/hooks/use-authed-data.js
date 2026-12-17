import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

/** GET helper for endpoints that need the signed-in user's token. */
export function useAuthedData(path) {
  const { authRequest } = useAuth();
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let alive = true;
    setState({ data: null, loading: true, error: null });
    authRequest(path)
      .then((r) => alive && setState({ data: r.data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }));
    return () => { alive = false; };
  }, [path, authRequest]);

  return { ...state, setData: (data) => setState((s) => ({ ...s, data })) };
}
