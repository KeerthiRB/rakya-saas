import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Fintal Finance, MIS Reports & Cloud Mesh Portal',
  description: 'Dedicated Owner, Accounts, Revenue Splits, Role-Scoped MIS Reports & Microservices Health Zone',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
