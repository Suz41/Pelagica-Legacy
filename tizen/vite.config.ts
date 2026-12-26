import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, '../packages/tv-frontend/src'),
            // Styled ASS is already converted to VTT in this legacy build.
            // Exclude JASSUB's module worker / modern WASM from the widget.
            jassub: path.resolve(import.meta.dirname, 'src/legacy-jassub.ts'),
        },
        dedupe: [
            'i18next',
            'react-i18next',
            'react',
            'react-dom',
            '@tanstack/react-query',
            '@noriginmedia/norigin-spatial-navigation',
        ],
    },
    build: {
        outDir: 'www',
        // Tizen 5.5 ships Chromium 69.
        target: 'chrome69',
        cssTarget: 'chrome69',
        // Packaged Tizen's file:// loader rejects ES module MIME checks.
        // Emit one classic script; the post-build step rewrites the HTML.
        modulePreload: false,
        cssCodeSplit: false,
        rolldownOptions: {
            output: {
                format: 'iife',
                name: 'PelagicaLegacy',
                codeSplitting: false,
            },
        },
    },
});
