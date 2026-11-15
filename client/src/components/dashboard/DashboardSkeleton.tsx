import { Skeleton } from '@/components/ui/skeleton';

export function DashboardSkeleton() {
  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[radial-gradient(circle_at_50%_15%,#fbfdff_0%,#eaf4fc_48%,#dcebf6_100%)]">
      <div className="absolute inset-0 bg-dots opacity-30" />
      <div className="absolute left-1/2 top-1/2 h-[420px] w-[760px] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-[48px] bg-white/30 blur-2xl" />

      <div className="relative flex h-full flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <div className="grid w-full max-w-[600px] grid-cols-3 gap-2.5">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex items-center gap-3 rounded-xl bg-white/90 px-3.5 py-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-2 w-16 rounded-full" />
                  <Skeleton className="h-5 w-14 rounded-md" />
                  <Skeleton className="h-2 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="ml-auto h-10 w-10 rounded-xl bg-white/90" />
          <div className="w-[300px] space-y-3 rounded-2xl bg-white/90 p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-2 w-16 rounded-full" />
                <Skeleton className="h-4 w-28 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-7 w-full rounded-lg" />
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-5 w-full rounded" />
            ))}
          </div>
        </div>

        <div className="flex-1" />

        <div className="flex items-end gap-4">
          <div className="w-full max-w-[min(860px,59vw)] space-y-3 rounded-2xl bg-white/90 p-4">
            <Skeleton className="h-4 w-40 rounded-full" />
            <div className="flex gap-4 pt-2">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-1.5">
                  <Skeleton className="h-7 w-7 rounded-full" />
                  <Skeleton className="h-2 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="ml-auto w-[clamp(330px,29vw,420px)] space-y-2 rounded-2xl bg-white/90 p-3">
            <Skeleton className="h-8 w-full rounded-lg" />
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-8 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
