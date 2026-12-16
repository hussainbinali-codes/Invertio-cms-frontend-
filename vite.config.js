import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const BUILD_VERSION = Date.now().toString();

const emitBuildVersionPlugin = () => ({
  name: 'emit-build-version',
  apply: 'build',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({ version: BUILD_VERSION })
    });
  }
});

// https://vite.dev/config/
export default defineConfig({
  define: {
    __BUNDLED_DEV__: false,
    __SERVER_FORWARD_CONSOLE__: false,
    __APP_BUILD_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  plugins: [react(), emitBuildVersionPlugin()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: [
      "litigation-oclc-accounting-pulse.trycloudflare.com" //all hosts ending with .trycloudflare.com
    ]
  }
})
