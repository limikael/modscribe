import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {modscribeVitePlugin} from '../src/server/modscribe-vite-plugin.js';

export default defineConfig({
    plugins: [
        react(),
        modscribeVitePlugin({pollInterval: 100})
    ]
});