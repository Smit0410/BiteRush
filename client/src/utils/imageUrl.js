// Resolve image paths returned by the backend (for example "/uploads/demo/x.jpg")
// against the backend origin, so Vercel never requests them from the frontend domain.

const FALLBACK_API_URL = 'http://localhost:5000/api';

const stripTrailingSlashes = (value) => value.replace(/\/+$/, '');

/**
 * Return the backend origin (no /api suffix, no trailing slash).
 * Example: "https://biterush-backend-63pq.onrender.com/api" -> "https://biterush-backend-63pq.onrender.com"
 */
export const getBackendBaseUrl = () => {
  const apiUrl = String(import.meta.env.VITE_API_URL || FALLBACK_API_URL).trim();
  const withoutTrailing = stripTrailingSlashes(apiUrl);
  return stripTrailingSlashes(withoutTrailing.replace(/(?:\/api)+$/i, ''));
};

/**
 * Convert an image path into a usable browser URL.
 *
 * - "/uploads/..." (or "uploads/...") -> "<backend origin>/uploads/..."
 * - "http(s)://...", "//...", "data:", "blob:" -> unchanged
 * - empty, null or undefined -> ""
 * - other relative paths (e.g. frontend assets like "/categories/x.jpg") -> unchanged
 */
export const getImageUrl = (path) => {
  if (path === null || path === undefined) return '';

  const value = String(path).trim();
  if (!value) return '';

  // Keep absolute URLs (external CDNs, Render URLs, data/blob previews) unchanged.
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return value;

  const normalizedPath = value.replace(/\\/g, '/').replace(/^\.?\/+/, '');

  // Only backend upload paths need the backend origin.
  if (!normalizedPath.toLowerCase().startsWith('uploads/')) return value;

  const baseUrl = getBackendBaseUrl();
  return baseUrl ? `${baseUrl}/${normalizedPath}` : `/${normalizedPath}`;
};

// Existing demo photo used only when a restaurant has no cover image or the image fails to load.
export const DEFAULT_RESTAURANT_COVER = '/uploads/demo/streetfood-1.jpg';

export default getImageUrl;
