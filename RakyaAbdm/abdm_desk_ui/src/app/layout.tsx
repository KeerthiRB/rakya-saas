import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rakya ABDM Cloud Desk — NHA M1 / M2 / M3 & CERT-In Gateway',
  description: 'Standalone multi-tenant Indian Cloud ABDM Compliance Portal (Single Bridge ID -> Multi-HFR)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
