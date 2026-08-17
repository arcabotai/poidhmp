import type { Metadata } from 'next';
import { DM_Sans, Instrument_Serif } from 'next/font/google';
import './globals.css';

const sans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'POIDHMP — POIDH Claim NFT Marketplace',
  description: 'Browse official POIDH v3 claim NFTs across Ethereum, Arbitrum, Base, and Degen. Discovery only — no listings or escrow.',
  metadataBase: new URL('https://poidhmp.arcabot.ai'),
  openGraph: {
    title: 'POIDHMP',
    description: 'Discovery marketplace for canonical POIDH claim NFTs.',
    url: 'https://poidhmp.arcabot.ai',
    siteName: 'POIDHMP',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'POIDHMP',
    description: 'Discovery marketplace for canonical POIDH claim NFTs.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${serif.variable}`}>{children}</body>
    </html>
  );
}
