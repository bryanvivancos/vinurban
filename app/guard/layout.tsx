import { SignOutButton } from "@/components/sign-out-button";
import { getCurrentProfile } from "@/services/auth";

export default async function GuardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,_oklch(0.95_0.03_180),_oklch(0.99_0.01_90))]">
      <header className="flex h-12 items-center justify-between px-4">
        <div className="flex items-baseline gap-2">
          <span className="font-bold tracking-tight text-teal-800">
            VinUrban
          </span>
          <span className="text-xs text-muted-foreground">
            {profile?.name ?? "Vigilante"}
          </span>
        </div>
        <SignOutButton />
      </header>
      <main>{children}</main>
    </div>
  );
}
