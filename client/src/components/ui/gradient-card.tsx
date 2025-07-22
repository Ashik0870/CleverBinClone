import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface GradientCardProps {
  title: string;
  description?: string;
  value: string | number;
  icon: LucideIcon;
  gradient?: "primary" | "secondary" | "accent" | "warm" | "cool" | "success" | "warning" | "danger";
  className?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function GradientCard({
  title,
  description,
  value,
  icon: Icon,
  gradient = "primary",
  className,
  trend,
}: GradientCardProps) {
  const gradientClasses = {
    primary: "bg-gradient-to-br from-violet-500 via-purple-500 to-blue-500 shadow-lg shadow-purple-500/30",
    secondary: "bg-gradient-to-br from-blue-500 via-cyan-500 to-teal-500 shadow-lg shadow-blue-500/30",
    accent: "bg-gradient-to-br from-emerald-500 via-green-500 to-lime-500 shadow-lg shadow-green-500/30",
    warm: "bg-gradient-to-br from-orange-400 via-pink-400 to-rose-500 shadow-lg shadow-pink-500/30",
    cool: "bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30",
    success: "bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30",
    warning: "bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 shadow-lg shadow-yellow-500/30",
    danger: "bg-gradient-to-br from-red-400 via-pink-500 to-rose-500 shadow-lg shadow-red-500/30",
  };

  return (
    <Card className={cn("card-hover-glow overflow-hidden border-0 bg-gradient-to-br from-background to-background/50 backdrop-blur-sm", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={cn("p-3 rounded-xl text-white transform hover:scale-110 transition-transform duration-300", gradientClasses[gradient])}>
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">{value}</div>
            {description && (
              <p className="text-sm text-muted-foreground mt-2 font-medium">
                {description}
              </p>
            )}
          </div>
          {trend && (
            <div className={cn(
              "text-sm flex items-center font-semibold px-2 py-1 rounded-full",
              trend.isPositive 
                ? "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/20" 
                : "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/20"
            )}>
              <span className="mr-1 text-lg">
                {trend.isPositive ? "↗" : "↘"}
              </span>
              {Math.abs(trend.value)}%
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}