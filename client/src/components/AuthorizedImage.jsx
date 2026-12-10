import { useEffect, useState } from 'react';
import { buildApiUrl, getAuthToken } from '../services/api';

/**
 * Renders an image either directly (data URL / static) or by fetching a protected
 * `/api/...` endpoint with the user's Bearer JWT token.
 */
export default function AuthorizedImage({ src, alt, className = '' }) {
  const isProtectedApi = typeof src === 'string' && src.startsWith('/api/');
  const [resolvedUrl, setResolvedUrl] = useState(isProtectedApi ? '' : src || '');

  useEffect(() => {
    if (!isProtectedApi) {
      setResolvedUrl(src || '');
      return;
    }

    let cancelled = false;
    let objectUrl = '';

    async function loadImage() {
      try {
        const token = getAuthToken();
        const res = await fetch(buildApiUrl(src), {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedUrl(objectUrl);
      } catch {
        // Leave fallback empty if fetch fails
      }
    }

    loadImage();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, isProtectedApi]);

  if (!resolvedUrl) return null;

  return <img src={resolvedUrl} alt={alt} className={className} />;
}
