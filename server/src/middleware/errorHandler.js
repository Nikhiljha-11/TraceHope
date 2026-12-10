import multer from 'multer';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Uploaded file exceeds the 5 MB limit.' });
    }
    return res.status(400).json({ error: err.message });
  }

  if (err && err.message) {
    const status = err.statusCode || 400;
    return res.status(status).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Internal server error.' });
}
