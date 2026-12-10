import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const PROJECT_ROOT = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, PROJECT_ROOT, '');

  return {
    plugins: [react()],
    server: {
      proxy: { '/api': `http://localhost:${PORT}` },
    },
  };
});
