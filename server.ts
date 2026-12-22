import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { aiRouter } from './server/routes/ai.ts';
import { authRouter } from './server/routes/auth.ts';
import { healthcareRouter } from './server/routes/healthcare.ts';
import { locationRouter } from './server/routes/location.ts';
import { queueRouter } from './server/routes/queue.ts';
import { securityRouter } from './server/routes/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Authenticated Patient Accounts, Gemini AI Medical Assistant, Real-Time Live Queue SSE, Live Location Discovery, Security & Healthcare API routes
  app.use('/api', aiRouter);
  app.use('/api', queueRouter);
  app.use('/api', authRouter);
  app.use('/api', locationRouter);
  app.use('/api', healthcareRouter);
  app.use('/api', securityRouter);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DocRxFind server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DocRxFind server:', err);
  process.exit(1);
});
