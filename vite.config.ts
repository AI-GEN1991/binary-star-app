import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The code changes often, the course data and React rarely: apart, a returning visitor fetches only what changed.
export default defineConfig({
  base: './', plugins: [react()], server: { port: 5173, strictPort: true },
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// }, { name: 'courses', test: /src\/data\/(?!drawings|sheets|posts)[\w-]+\.json$/ }] } } } }
});
