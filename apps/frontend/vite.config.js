import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// 开发期 Vite proxy 将 /api 与 /uploads 反代到后端 :8000（DEV §12）
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': 'http://localhost:8000',
            '/uploads': 'http://localhost:8000',
        },
    },
    preview: {
        port: 4173,
        proxy: {
            '/api': 'http://localhost:8000',
            '/uploads': 'http://localhost:8000',
        },
    },
    build: {
        // 沙箱拦截 emptyOutDir 的 trash/rm 操作，此处关闭由构建自行覆盖（产物为 hash 命名）
        emptyOutDir: false,
    },
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
});
