import { Suspense } from 'react';
import FinancePortalWorkspace from '@/components/FinancePortalWorkspace';

export default function FinanceHomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading Fintal Finance & MIS Portal...</div>}>
      <FinancePortalWorkspace />
    </Suspense>
  );
}
