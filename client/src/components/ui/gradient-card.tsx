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
    primary: "bg-gradient-to-br from-purple-500 to-blue-600",
    secondary: "bg-gradient-to-br from-blue-500 to-green-500",
    accent: "bg-gradient-to-br from-green-400 to-blue-500",
    warm: "bg-gradient-to-br from-orange-400 to-pink-500",
    cool: "bg-gradient-to-br from-blue-400 to-purple-500",
    success: "bg-gradient-to-br from-green-400 to-emerald-500",
    warning: "bg-gradient-to-br from-yellow-400 to-orange-500",
    danger: "bg-gradient-to-br from-red-400 to-pink-500",
  };

  return (
    <Card className={cn("card-hover overflow-hidden", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={cn("p-3 rounded-lg text-white", gradientClasses[gradient])}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold">{value}</div>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">
                {description}
              </p>
            )}
          </div>
          {trend && (
            <div className={cn(
              "text-sm flex items-center",
              trend.isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
            )}>
              <span className="mr-1">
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