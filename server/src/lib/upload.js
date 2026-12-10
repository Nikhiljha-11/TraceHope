import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

export const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'private');
fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });

const IMAGE_MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const FIR_MIME_EXTENSIONS = {
  ...IMAGE_MIME_EXTENSIONS,
  'application/pdf': '.pdf',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PRIVATE_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = FIR_MIME_EXTENSIONS[file.mimetype] || '';
    const safeName = `${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  },
});

export const caseUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'photo') {
      if (!IMAGE_MIME_EXTENSIONS[file.mimetype]) {
        return cb(new Error('Photo must be a JPG, PNG, or WEBP image.'));
      }
      return cb(null, true);
    }
    if (file.fieldname === 'firDocument') {
      if (!FIR_MIME_EXTENSIONS[file.mimetype]) {
        return cb(new Error('FIR document must be a PDF, JPG, PNG, or WEBP file.'));
      }
      return cb(null, true);
    }
    return cb(new Error('Unexpected upload field.'));
  },
});

export const sightingUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_EXTENSIONS[file.mimetype]) {
      return cb(new Error('Sighting photo must be a JPG, PNG, or WEBP image.'));
    }
    return cb(null, true);
  },
});
