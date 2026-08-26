import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={logo}
      alt="BookCognitio logo"
      className={cn("h-8 w-8 rounded-lg object-contain", className)}
    />
  );
}

export function Brand({
  className,
  to = "/",
}: {
  className?: string;
  to?: string;
}) {
  return (
    <Link
      to={to}
      className={cn("flex items-center gap-2.5 no-underline", className)}
    >
      <Logo />
      <span className="text-xl leading-none tracking-tight">
        Book<span className="font-semibold text-highlight-ink">Cognitio</span>
      </span>
    </Link>
  );
}
