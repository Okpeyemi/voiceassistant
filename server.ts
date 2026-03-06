import 'dotenv/config';
import { createServer, IncomingMessage } from 'http';
import { parse } from 'url';
import next from 'next';
import { WebSocketServer, WebSocket } from 'ws';
import { Duplex } from 'stream';
import { handleWebSocket } from './lib/ws-handler';

const dev = process.env.NODE_ENV !== 'production';
const port = parseInt(process.env.PORT ?? '3000', 10);

const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url ?? '/', true);
    handle(req, res, parsedUrl);
  });

  // WebSocket en mode noServer pour ne pas intercepter les upgrades Next.js HMR
  const wss = new WebSocketServer({ noServer: true });

  // Récupère le handler d'upgrade de Next.js (HMR webpack-hmr, etc.)
  const nextApp = app as unknown as {
    getUpgradeHandler?: () => (req: IncomingMessage, socket: Duplex, head: Buffer) => void;
  };
  const nextUpgradeHandler = nextApp.getUpgradeHandler?.();

  httpServer.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const { pathname } = parse(req.url ?? '/');

    if (pathname === '/ws') {
      // Notre WebSocket applicatif
      wss.handleUpgrade(req, socket, head, (client) => {
        wss.emit('connection', client, req);
      });
    } else if (nextUpgradeHandler) {
      // HMR Next.js (_next/webpack-hmr, etc.)
      nextUpgradeHandler(req, socket, head);
    } else {
      // Aucun handler → fermer proprement
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    console.log('[wss] Nouvelle connexion WebSocket');
    handleWebSocket(ws, req);
  });

  wss.on('error', (err: Error) => {
    console.error('[wss] Erreur serveur WebSocket:', err);
  });

  httpServer.listen(port, () => {
    const mode = dev ? 'développement' : 'production';
    console.log(`✅ Voice Form Assistant démarré en mode ${mode}`);
    console.log(`   → http://localhost:${port}`);
    console.log(`   → ws://localhost:${port}/ws`);
  });
});
