import type { Metadata, Viewport } from 'next';
import './globals.css';
import { APP_DESCRIPTION, APP_NAME } from '@/lib/copy';
import { AppShell } from '@/components/app-shell';
import { PwaRegister } from '@/components/pwa-register';
import { VaultProvider } from '@/components/vault-provider';

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  robots: { index: false, follow: false, nocache: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: '#0b0e12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className="dark">
      <body>
        <VaultProvider>
          <AppShell>{children}</AppShell>
        </VaultProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
