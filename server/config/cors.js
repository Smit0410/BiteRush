// CORS origin validation for the BiteRush API.
// Origins are compared after trimming whitespace and removing trailing slashes,
// because browsers always send Origin without a trailing slash.

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

// Origins that are always allowed (local development + the two production URLs).
const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'https://biterush-ten-eta.vercel.app',
  'https://biterush-git-main-smit0410s-projects.vercel.app',
];

// Vercel preview / branch deployments of this project only.
// Example: https://biterush-8f2c1a9-smit0410s-projects.vercel.app
// Does NOT match other Vercel projects or unrelated vercel.app domains.
const VERCEL_PREVIEW_PATTERN = /^https:\/\/biterush-[a-z0-9-]+-smit0410s-projects\.vercel\.app$/;

const parseOrigins = (raw) =>
  String(raw || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

const createOriginValidator = ({
  clientUrl = process.env.CLIENT_URL,
  allowVercelPreviews = process.env.ALLOW_VERCEL_PREVIEWS !== 'false',
} = {}) => {
  const allowedOrigins = new Set([...DEFAULT_ORIGINS, ...parseOrigins(clientUrl)]);

  return (origin) => {
    if (!origin) return true; // server-to-server or curl requests have no Origin
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.has(normalized)) return true;
    if (allowVercelPreviews && VERCEL_PREVIEW_PATTERN.test(normalized.toLowerCase())) return true;
    return false;
  };
};

module.exports = {
  normalizeOrigin,
  parseOrigins,
  createOriginValidator,
  DEFAULT_ORIGINS,
  VERCEL_PREVIEW_PATTERN,
};
