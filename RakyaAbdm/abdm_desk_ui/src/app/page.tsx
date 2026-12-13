import { Suspense } from 'react';
import AbdmDeskWorkspace from '@/components/AbdmDeskWorkspace';

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading Rakya ABDM Cloud Desk...</div>}>
      <AbdmDeskWorkspace />
    </Suspense>
  );
}
