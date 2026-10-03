import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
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
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">404</p>
        <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
        <p className="mx-auto max-w-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
      </div>
      <Button asChild variant="outline" className="rounded-full">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Link>
      </Button>
    </div>
  );
}
