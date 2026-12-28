import Link from "next/link";
import { Coffee } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Coffee className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <span className="text-lg font-semibold tracking-tight">Roastline</span>
      </Link>
      {children}
    </div>
  );
}

