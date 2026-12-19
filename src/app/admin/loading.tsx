export default function AdminLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 text-slate-100">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-400/40 bg-indigo-500/15 text-xl font-bold tracking-tight text-indigo-300 animate-pulse">
        TI
      </div>
      <div className="text-center">
        <p className="text-sm font-medium">Memuat area admin Quiz TI AI...</p>
        <p className="text-xs text-slate-400">Menyiapkan sesi dan panel</p>
      </div>
    </div>
  );
}