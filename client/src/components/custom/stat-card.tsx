import { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: number | string;
  icon?: ReactNode;
  percentageChange?: number;
  percentageText?: string;
  footerText?: string;
  footerLink?: string;
}

export function StatCard({
  title,
  value,
  icon,
  percentageChange,
  percentageText,
  footerText,
  footerLink,
}: StatCardProps) {
  const isPositive = typeof percentageChange === 'number' && percentageChange > 0;
  const isNegative = typeof percentageChange === 'number' && percentageChange < 0;

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-medium text-neutral-900">{title}</h3>
          {icon && <div className="text-neutral-400">{icon}</div>}
        </div>
        <div className="mt-2 flex items-baseline">
          <p className="text-3xl font-semibold">{value}</p>
          {typeof percentageChange === 'number' && (
            <span className={`ml-2 text-sm flex items-center ${isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-neutral-500'}`}>
              {isPositive ? (
                <ArrowUpRight className="inline mr-1 h-3 w-3" />
              ) : isNegative ? (
                <ArrowDownRight className="inline mr-1 h-3 w-3" />
              ) : null}
              {isPositive ? '+' : ''}{percentageChange}%
              {percentageText && <span className="text-neutral-500 ml-1">{percentageText}</span>}
            </span>
          )}
        </div>
      </CardContent>
      {footerText && (
        <CardFooter className="px-6 py-3 border-t">
          {footerLink ? (
            <Link to={footerLink} className="text-sm text-primary hover:underline flex items-center">
              {footerText}
              <ArrowUpRight className="ml-1 h-3 w-3" />
            </Link>
          ) : (
            <span className="text-sm text-muted-foreground">{footerText}</span>
          )}
        </CardFooter>
      )}
    </Card>
  );
}