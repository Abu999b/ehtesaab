import './globals.css';
import SW from '@/components/SW';

export const metadata = {
  title: 'Ehtesaab',
  description: 'Daily self-accountability: salah, Qur\u2019an, mutalla, health, reflection and more.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Ehtesaab', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#16365c' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}<SW /></body>
    </html>
  );
}
