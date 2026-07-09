import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig, loadEnv } from 'vite';

async function readBody(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
}

function netlifyFunctionDevPlugin() {
  return {
    name: 'netlify-function-dev-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        const match = url.match(/^\/\.netlify\/functions\/([a-z-]+)$/);

        if (!match) {
          next();
          return;
        }

        try {
          const { handler } = await import(`./netlify/functions/${match[1]}.mjs`);
          const result = await handler({
            httpMethod: req.method,
            headers: req.headers,
            body: await readBody(req),
            path: url,
          });

          res.statusCode = result.statusCode || 200;

          for (const [key, value] of Object.entries(result.headers || {})) {
            res.setHeader(key, value);
          }

          res.end(result.body || '');
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(
            JSON.stringify({
              error: '로컬 Netlify Function 어댑터 오류',
              detail: error instanceof Error ? error.message : String(error),
            }),
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));

  return {
    plugins: [vue(), netlifyFunctionDevPlugin()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
