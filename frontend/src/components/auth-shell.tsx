import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/videos/soc-team-poster.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          aria-hidden
          className="animate-ken-burns object-cover opacity-45"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/20" />
        <div aria-hidden className="grid-lines absolute inset-0" />

        <Link href="/" className="relative inline-flex">
          <Image
            src="/brand/logo-horizontal-white.png"
            alt="Gomnitech Solutions Ltd."
            width={319}
            height={100}
            className="h-10 w-auto"
          />
        </Link>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
            Community Commitment
          </span>
          <p className="mt-6 text-2xl font-semibold leading-snug">
            At the heart of Gomnitech is our free cybersecurity training initiative. Our goal is to train{" "}
            <span className="text-secondary">1,000 individuals</span>, equipping them with practical skills,
            mentorship, and a clear pathway into the tech industry.
          </p>
        </div>
      </aside>

      <main className="flex flex-col bg-surface px-4 py-8 sm:px-8 lg:bg-background">
        <Link href="/" className="mb-10 inline-flex self-start lg:hidden">
          <Image
            src="/brand/logo-horizontal-primary.png"
            alt="Gomnitech Solutions Ltd."
            width={319}
            height={100}
            priority
            className="h-8 w-auto"
          />
        </Link>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
