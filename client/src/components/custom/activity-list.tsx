import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";

interface Activity {
  id: number;
  userId: number;
  userName: string;
  action: string;
  createdAt: string;
  details?: any;
}

interface ActivityListProps {
  activities: Activity[];
  isLoading?: boolean;
  viewAllLink?: string;
  limit?: number;
}

export function ActivityList({ activities, isLoading, viewAllLink, limit }: ActivityListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-pulse space-y-4 w-full">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex space-x-3">
              <div className="h-10 w-10 rounded-full bg-neutral-200"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-neutral-200 rounded w-1/4"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No recent activity to display.
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  const displayActivities = limit ? activities.slice(0, limit) : activities;

  return (
    <div className="space-y-4">
      {displayActivities.map((activity) => (
        <div key={activity.id} className="flex items-start gap-4 pb-4 border-b border-neutral-100">
          <Avatar className="h-8 w-8">
            <AvatarFallback>
              {getInitials(activity.userName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">{activity.userName}</span>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
              </span>
            </div>
            <p className="text-sm mt-1">{activity.action}</p>
            {activity.details && (
              <div className="text-xs mt-1 text-muted-foreground">
                {typeof activity.details === 'object' 
                  ? Object.entries(activity.details)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(', ')
                  : activity.details}
              </div>
            )}
          </div>
        </div>
      ))}

      {viewAllLink && activities.length > (limit || 5) && (
        <div className="flex justify-center pt-2">
          <Link
            to={viewAllLink}
            className="text-sm text-primary hover:underline"
          >
            View all activity
          </Link>
        </div>
      )}
    </div>
  );
}