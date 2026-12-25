const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const SERVER_ROOT = path.join(__dirname, '..');

// Verification documents are private. They are stored outside the public
// uploads folder and are never served by express.static. In production set
// PRIVATE_UPLOAD_DIR to a Render persistent disk mount (for example
// /var/data/biterush-docs). Local development defaults to server/private_uploads.
const resolvePrivateDir = () => {
  const configured = String(process.env.PRIVATE_UPLOAD_DIR || '').trim();
  if (!configured) return path.join(SERVER_ROOT, 'private_uploads');
  return path.isAbsolute(configured) ? configured : path.join(SERVER_ROOT, configured);
};

const PRIVATE_UPLOAD_DIR = resolvePrivateDir();
fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });

const ALLOWED_DOCUMENT_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, PRIVATE_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = ALLOWED_DOCUMENT_TYPES[file.mimetype] || '.bin';
    // A random name keeps the original filename out of the disk path.
    cb(null, `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_DOCUMENT_TYPES[file.mimetype]) {
    return cb(null, true);
  }
  cb(new ApiError(400, 'Only JPG, PNG, WEBP or PDF files are allowed'));
};

const privateUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Resolve a stored filename to an absolute path inside the private folder.
// Returns null for anything that tries to escape the folder.
const resolvePrivateFilePath = (filename) => {
  const name = String(filename || '');
  if (!name || name !== path.basename(name) || name.includes('..')) return null;
  const fullPath = path.resolve(PRIVATE_UPLOAD_DIR, name);
  const root = path.resolve(PRIVATE_UPLOAD_DIR);
  if (!fullPath.startsWith(root + path.sep)) return null;
  return fullPath;
};

const removePrivateFile = (filename) => {
  const fullPath = resolvePrivateFilePath(filename);
  if (!fullPath) return;
  fs.promises.unlink(fullPath).catch(() => {});
};

module.exports = {
  privateUpload,
  PRIVATE_UPLOAD_DIR,
  ALLOWED_DOCUMENT_TYPES,
  resolvePrivateFilePath,
  removePrivateFile,
};
