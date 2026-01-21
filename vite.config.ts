import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      base: '/',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        outDir: 'dist',
        assetsDir: 'assets',
        chunkSizeWarningLimit: 1000,
        rollupOptions: {
          output: {
            manualChunks: {
              // Vendor chunks
              'vendor-react': ['react', 'react-dom'],
              'vendor-charts': ['recharts', 'react-google-charts'],
              'vendor-ui': ['lucide-react', 'framer-motion'],
              'vendor-utils': ['xlsx'],
              
              // App chunks
              'pages': [
                './pages/DashboardPage.tsx',
                './pages/StudentsPage.tsx',
                './pages/PartnersPage.tsx',
                './pages/ReportsPage.tsx',
                './pages/SettingsPage.tsx',
                './pages/SupportPage.tsx'
              ],
              'components': [
                './components/common/StudentsTable.tsx',
                './components/common/StatCard.tsx',
                './components/common/RiskDistributor.tsx',
                './components/layout/Header.tsx',
                './components/layout/Sidebar.tsx'
              ],
              'dashboards': [
                './partner-dashboard/PartnerApp.tsx',
                './student-dashboard/StudentApp.tsx'
              ]
            }
          }
        }
      }
    };
});
