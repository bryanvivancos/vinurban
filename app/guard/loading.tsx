import { Skeleton } from "@/components/ui/skeleton";

export default function GuardLoading() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
      <Skeleton className="size-24 rounded-full" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-14 w-64 rounded-lg" />
    </div>
  );
}
