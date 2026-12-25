import { defineConfig } from 'vite'
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500, cssMinify: false /* the squeezer throws away a `translate` that shares a rule with a `transform`, and every speech box ends up half off the screen */ }, server: { host: '127.0.0.1', port: 5173 } })
