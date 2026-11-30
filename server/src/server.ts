import net from 'net';
import path from 'path';
import { spawn } from 'child_process';
import app from './app';
import { env } from './config/env.config';

function isPortOpen(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1200);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function startServer() {
  if (env.NODE_ENV === 'development') {
    const pgReady = await isPortOpen(5432);
    if (!pgReady) {
      console.info(
        '[Server] PostgreSQL port 5432 is offline. Bootstrapping embedded PostgreSQL...'
      );
      try {
        const scriptPath = path.resolve(__dirname, '../scripts/embedded-pg.mjs');
        const proc = spawn('node', [scriptPath], {
          detached: true,
          stdio: 'ignore',
        });
        proc.unref();

        for (let i = 0; i < 15; i++) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          if (await isPortOpen(5432)) {
            console.info('[Server] Embedded PostgreSQL is online and ready.');
            break;
          }
        }
      } catch (err) {
        console.warn('[Server] Warning: Failed to spawn embedded PostgreSQL:', err);
      }
    }
  }

  const server = app.listen(env.PORT, () => {
    console.info(`[Server] Real Estate API listening on http://localhost:${env.PORT}`);
    console.info(`[Server] Environment: ${env.NODE_ENV}`);
    console.info(`[Server] Health check available at http://localhost:${env.PORT}/api/health`);
  });

  const handleShutdown = (signal: string) => {
    console.info(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.info('[Server] HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => handleShutdown('SIGINT'));
  process.on('SIGTERM', () => handleShutdown('SIGTERM'));

  return server;
}

const serverPromise = startServer();
export default serverPromise;
