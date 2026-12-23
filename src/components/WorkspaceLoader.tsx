export default function WorkspaceLoader() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-fp-ivory px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-7xl space-y-5 lg:px-10 xl:px-14">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-fp-border/70" />
        <div className="h-36 w-full animate-pulse rounded-2xl bg-fp-emerald/15" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-56 animate-pulse rounded-2xl bg-fp-surface border border-fp-border lg:col-span-5" />
          <div className="h-56 animate-pulse rounded-2xl bg-fp-surface border border-fp-border lg:col-span-7" />
        </div>
      </div>
    </div>
  );
}
