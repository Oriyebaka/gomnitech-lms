"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-6 py-24 text-center">
      <Image
        src="/brand/logo-horizontal-primary.png"
        alt="Gomnitech Solutions Ltd."
        width={319}
        height={100}
        className="h-9 w-auto"
      />
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-destructive">Something went wrong</p>
        <h1 className="text-2xl font-bold text-foreground">We hit an unexpected error</h1>
        <p className="mx-auto max-w-sm text-muted-foreground">
          Please try again. If this keeps happening, contact support.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={reset} className="rounded-full">
          <RotateCcw className="h-4 w-4" />
          Try again
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back home
          </Link>
        </Button>
      </div>
    </div>
  );
}
