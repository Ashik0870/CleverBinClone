import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface QuickActionCardProps {
  icon: React.ReactNode;
  title: string;
  href: string;
  onClick?: () => void;
}

export function QuickActionCard({ icon, title, href, onClick }: QuickActionCardProps) {
  return (
    <Link href={href}>
      <div
        className={cn(
          "flex items-center p-3 text-base font-medium text-neutral-700",
          "bg-neutral-50 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
        )}
        onClick={onClick}
      >
        <span className="flex-shrink-0 text-primary-600">{icon}</span>
        <span className="ml-3">{title}</span>
      </div>
    </Link>
  );
}
