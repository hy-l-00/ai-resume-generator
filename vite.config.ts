import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { PDFParse } from 'pdf-parse';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const aiProxyPlugin = {
    name: 'ai-chat-proxy',
    configureServer(server: any) {
      server.middlewares.use('/api/ai/chat', async (req: any, res: any) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }

        try {
          const body = await new Promise<string>((resolve, reject) => {
            let data = '';
            req.on('data', (chunk: Buffer) => {
              data += chunk.toString();
            });
            req.on('end', () => resolve(data));
            req.on('error', reject);
          });

          const payload = JSON.parse(body || '{}');
          const { baseUrl, apiKey, model, messages, temperature } = payload;
          const normalizedBaseUrl = String(baseUrl || '').replace(/\/+$/, '').replace(/\/chat\/completions$/, '');

          if (!normalizedBaseUrl || !apiKey || !model || !Array.isArray(messages)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: { message: 'Missing required AI proxy parameters.' } }));
            return;
          }

          const upstream = await fetch(`${normalizedBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: temperature ?? 0.2,
            }),
          });

          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
          res.end(text);
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            error: {
              message: error instanceof Error ? error.message : 'Proxy request failed.',
            },
          }));
        }
      });

      server.middlewares.use('/api/parse/pdf', async (req: any, res: any) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }

        try {
          const chunks: Buffer[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk: Buffer) => chunks.push(chunk));
            req.on('end', () => resolve());
            req.on('error', reject);
          });

          const parser = new PDFParse({ data: Buffer.concat(chunks) });
          const parsed = await parser.getText();
          await parser.destroy();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ text: parsed.text || '' }));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({
            error: {
              message: error instanceof Error ? error.message : 'PDF parse failed.',
            },
          }));
        }
      });
    },
  };

  return {
    plugins: [react(), tailwindcss(), aiProxyPlugin],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.APP_URL': JSON.stringify(env.APP_URL),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
