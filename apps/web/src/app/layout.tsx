import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Aether HR — Experience Platform',
  description: 'AI-powered HR & employee experience platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="app-bg">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
