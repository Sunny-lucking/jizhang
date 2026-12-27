import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // 前端与后端共用仓库根目录的 .env；VITE_* 由前端读取
  const env = loadEnv(mode, fileURLToPath(new URL('..', import.meta.url)), '');
  const authTarget = env.VITE_AUTH_TARGET || 'http://127.0.0.1:8787';
  const apiTarget = env.VITE_API_TARGET || 'http://127.0.0.1:8793';

  return {
    envDir: '..',
    // 线上部署在 https://<主站域名>/jz/：VITE_BASE=/jz/；本地开发默认 /
    base: env.VITE_BASE || '/',
    plugins: [vue()],
    resolve: {
      // 共享登录组件通过 file: 软链引入，强制复用宿主的 vue/pinia 实例
      dedupe: ['vue', 'pinia'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: Number(env.VITE_PORT || 5176),
      strictPort: false,
      host: '0.0.0.0',
      proxy: {
        // 统一登录 + 公共消息接口走主站（线上同源 /api 直接由 Nginx 交给主站 8787）
        '/api': { target: authTarget, changeOrigin: true },
        // 主站上传的头像等静态资源
        '/uploads': { target: authTarget, changeOrigin: true },
        // 主站托管的阿里云一键登录 H5 SDK（/vendor/numberAuth-web-sdk.js）
        '/vendor': { target: authTarget, changeOrigin: true },
        // 记账业务接口走本服务（统一前缀 /jz/api，本地与线上路径一致）
        '/jz/api': { target: apiTarget, changeOrigin: true },
        // 记账图片上传/访问也走本服务（/jz/uploads/...）
        '/jz/uploads': { target: apiTarget, changeOrigin: true },
      },
    },
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: 900,
    },
  };
});
