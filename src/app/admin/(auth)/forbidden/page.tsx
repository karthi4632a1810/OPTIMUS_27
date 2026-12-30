import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { currentUser } from '@/lib/auth';
import { firstAllowedPath } from '@/lib/rbac';
export default async function Forbidden() {
  const u = await currentUser();
  return (
    <div className="rounded-3xl bg-white p-8 text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-rose-500"/>
      <h1 className="mt-4 text-xl font-bold">You don’t have access to this page</h1>
      <p className="mt-2 text-sm text-slate-500">Your role does not include this module. Ask a Super Admin if you need access.</p>
      <Link href={u ? firstAllowedPath(u.role) : '/admin/login'} className="btn-primary mt-6">Go to my workspace</Link>
    </div>
  );
}
