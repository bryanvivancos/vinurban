import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_oklch(0.92_0.04_180),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_oklch(0.94_0.03_80),_transparent_50%)]"
      />
      <div className="relative w-full max-w-sm space-y-8">
        <div className="text-center">
          <p className="text-sm font-semibold tracking-[0.2em] text-teal-800 uppercase">
            VinUrban
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Control de Vigilancia
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Inicia sesión para continuar
          </p>
        </div>
        <div className="rounded-2xl border bg-card/80 p-6 shadow-sm backdrop-blur">
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
