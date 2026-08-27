import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// 开发期 Vite proxy 将 /api 与 /uploads 反代到后端 :8000（DEV §12）
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5174,
        proxy: { '/api': 'http://localhost:8000', '/uploads': 'http://localhost:8000' },
    },
    preview: {
        port: 4174,
        proxy: { '/api': 'http://localhost:8000', '/uploads': 'http://localhost:8000' },
    },
    // 沙箱拦截 emptyOutDir 的 trash 步骤，关闭后由 hash 命名安全覆盖（同 M3 前台）
    build: { emptyOutDir: false },
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
});
