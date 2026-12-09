import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const backendDir = fileURLToPath(new URL('../Backend/', import.meta.url));
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export default defineConfig(({ mode, command, isPreview }) => {
  const { API_TARGET } = loadEnv(mode, process.cwd(), 'API_TARGET');
  const { PORT, JFORGE_API_KEY } = loadEnv(mode, backendDir, ['PORT', 'JFORGE_API_KEY']);
  const localTarget = `http://127.0.0.1:${PORT || 5000}`;
  const target = API_TARGET || localTarget;
  const isLocalDev = command === 'serve' && !isPreview &&
    ['localhost', '127.0.0.1', '[::1]'].includes(new URL(target).hostname);

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          configure(proxy) {
            proxy.on('proxyReq', (proxyReq, req) => {
              if (!isLocalDev || !JFORGE_API_KEY) return;
              const path = req.url ?? '';
              const listServers = req.method === 'GET' && path === '/api/discord/servers';
              const listarCanais = req.method === 'GET' && /^\/api\/discord\/servers\/[0-9]{1,20}\/channels$/.test(path);

              const enviarMensagem = req.method === 'POST' && /^\/api\/discord\/channels\/[0-9]{1,20}\/messages$/.test(path);
              if (
                (listServers || listarCanais || enviarMensagem) && req.headers['sec-fetch-site'] === 'same-origin' && loopback.has(req.socket.remoteAddress) 
              ) {
                proxyReq.setHeader('Authorization', `Bearer ${JFORGE_API_KEY}`);
              }
            });
          },
        },
      },
    },
  };
});
