import 'dotenv/config';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`TraceHope API running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Another TraceHope server may already be running — close the old terminal or update PORT in server/.env.`
    );
    process.exit(1);
  }
  throw err;
});

async function shutdown() {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
