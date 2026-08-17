import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { WalletProvider } from '@/components/WalletProvider';
import './globals.css';

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'poidhmp — poidh claim nft marketplace',
  description: 'browse official poidh v3 claim nfts across ethereum, arbitrum, base, and degen. discovery only — no listings or escrow.',
  metadataBase: new URL('https://poidhmp.arcabot.ai'),
  openGraph: {
    title: 'poidhmp',
    description: 'discovery marketplace for canonical poidh claim nfts.',
    url: 'https://poidhmp.arcabot.ai',
    siteName: 'poidhmp',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'poidhmp',
    description: 'discovery marketplace for canonical poidh claim nfts.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${sans.className}`}>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
