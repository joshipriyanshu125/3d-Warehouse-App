import { Skeleton } from '@/components/ui/skeleton';

export function DashboardSkeleton() {
  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[radial-gradient(circle_at_50%_15%,#fbfdff_0%,#eaf4fc_48%,#dcebf6_100%)]">
      <div className="absolute inset-0 bg-dots opacity-30" />
      <div className="absolute left-1/2 top-1/2 h-[420px] w-[760px] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-[48px] bg-white/30 blur-2xl" />

      <div className="relative flex h-full flex-col gap-3 p-3 xl:pr-[372px]">
        <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="panel rounded-2xl px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-4 w-4 rounded-md" />
                <Skeleton className="h-2 w-20 rounded-full" />
              </div>
              <div className="mt-2 flex items-end justify-between">
                <Skeleton className="h-6 w-16 rounded-md" />
                <Skeleton className="h-6 w-16 rounded-md" />
              </div>
              <Skeleton className="mt-2 h-2 w-28 rounded-full" />
            </div>
          ))}
        </div>

        <div className="flex-1" />

        <div className="flex items-end justify-between gap-3">
          <div className="w-[360px] shrink-0 space-y-2">
            <Skeleton className="h-9 w-[260px] rounded-xl" />
            <div className="panel space-y-3 rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <Skeleton className="h-7 w-7 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-2.5 w-28 rounded-full" />
                  <Skeleton className="h-2 w-20 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-3 w-40 rounded-full" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
          </div>
          <div className="panel w-[460px] max-w-[56%] space-y-3 rounded-2xl p-4">
            <Skeleton className="h-3 w-32 rounded-full" />
            <Skeleton className="h-7 w-full rounded-lg" />
            <div className="space-y-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-3 hidden h-[calc(100%-1.5rem)] w-[352px] xl:block">
        <div className="panel flex h-full flex-col rounded-2xl p-4">
          <Skeleton className="h-2.5 w-24 rounded-full" />
          <div className="mt-4 flex items-center gap-2.5">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-32 rounded-full" />
              <Skeleton className="h-2.5 w-24 rounded-full" />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
          <div className="mt-4 space-y-2">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-8 w-full rounded-lg" />
            ))}
          </div>
          <div className="mt-auto space-y-2 border-t border-ink-100 pt-4">
            <Skeleton className="h-2.5 w-20 rounded-full" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <Skeleton className="h-2.5 w-3/4 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
