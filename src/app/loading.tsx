import { Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-accent">
      <Spinner size={40} label="Loading" />
    </div>
  );
}
