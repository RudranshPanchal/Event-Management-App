import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = `http://127.0.0.1:${process.env.PORT || env.PORT || 4000}`;

  return {
    server: { proxy: { '/api': target, '/uploads': target } },
    esbuild: { jsx: 'automatic' },
  };
});
