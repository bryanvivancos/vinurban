import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { getCurrentProfile } from "@/services/auth";
import { cn } from "@/lib/utils";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  const isSuperAdmin = profile?.role === "superadmin";

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,_oklch(0.97_0.01_180),_oklch(0.985_0.005_90))]">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <Link href="/admin" className="flex items-baseline gap-2 shrink-0">
              <span className="text-lg font-bold tracking-tight text-teal-800">
                VinUrban
              </span>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {isSuperAdmin ? "SuperAdmin" : "Administración"}
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <NavLink href="/admin">Familias</NavLink>
              {isSuperAdmin && (
                <NavLink href="/admin/users">Usuarios</NavLink>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {profile?.name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-2.5 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      )}
    >
      {children}
    </Link>
  );
}
