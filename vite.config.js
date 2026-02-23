import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.js'),
      name: 'echartsExtensionMaplibre',
      fileName: 'echarts-extension-maplibre',
    },
    rollupOptions: {
      // Make sure to externalize deps that shouldn't be bundled
      external: ['echarts', 'maplibre-gl'],
      output: {
        // Provide global variables to use in the UMD build
        globals: {
          echarts: 'echarts',
          'maplibre-gl': 'maplibregl'
        }
      }
    }
  }
});
