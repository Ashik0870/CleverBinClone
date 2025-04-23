import { useQuery } from "@tanstack/react-query";
import { useToast } from "./use-toast";

export type DashboardData = {
  counts: {
    subjects: number;
    questions: number;
    papers: number;
    templates: number;
  };
  recentActivities: Array<{
    id: number;
    userId: number;
    instituteId: number;
    action: string;
    details: any;
    createdAt: string;
    user?: {
      id: number;
      name: string;
    };
  }>;
  recentPapers: Array<{
    id: number;
    title: string;
    instituteId: number;
    subjectId: number;
    createdAt: string;
    status: string;
  }>;
  questionsByType: Array<{
    type: string;
    count: number;
  }>;
  questionsByDifficulty: Array<{
    difficulty: string;
    count: number;
  }>;
};

export type AnalyticsData = {
  questionDistribution: {
    byType: Array<{
      type: string;
      count: number;
    }>;
    byDifficulty: Array<{
      difficulty: string;
      count: number;
    }>;
  };
  trendsOverTime: {
    papers: Array<{
      month: string;
      count: number;
    }>;
    questions: Array<{
      month: string;
      count: number;
    }>;
  };
  topSubjects: Array<{
    name: string;
    question_count: number;
  }>;
  activeUsers: Array<{
    id: number;
    name: string;
    activity_count: number;
  }>;
};

export function useDashboard(instituteId?: number) {
  const { toast } = useToast();
  
  return useQuery<DashboardData>({
    queryKey: ["/api/dashboard", instituteId],
    queryFn: async ({ queryKey }) => {
      const [_, instituteIdParam] = queryKey;
      if (!instituteIdParam) {
        // Return empty data structure instead of throwing error
        return {
          counts: {
            subjects: 0,
            questions: 0,
            papers: 0,
            templates: 0
          },
          recentActivities: [],
          recentPapers: [],
          questionsByType: [],
          questionsByDifficulty: []
        };
      }
      
      const response = await fetch(`/api/dashboard?instituteId=${instituteIdParam}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to fetch dashboard data");
      }
      
      return response.json();
    },
    enabled: true, // Always enabled, handle missing instituteId inside the queryFn
    onError: (error: Error) => {
      console.error("Error fetching dashboard data:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch dashboard data",
        variant: "destructive",
      });
    },
  });
}

export function useAnalytics(instituteId?: number) {
  const { toast } = useToast();
  
  return useQuery<AnalyticsData>({
    queryKey: ["/api/analytics/dashboard", instituteId],
    queryFn: async ({ queryKey }) => {
      const [_, instituteIdParam] = queryKey;
      if (!instituteIdParam) {
        // Return empty data structure instead of throwing error
        return {
          questionDistribution: {
            byType: [],
            byDifficulty: []
          },
          trendsOverTime: {
            papers: [],
            questions: []
          },
          topSubjects: [],
          activeUsers: []
        };
      }
      
      const response = await fetch(`/api/analytics/dashboard?instituteId=${instituteIdParam}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to fetch analytics data");
      }
      
      return response.json();
    },
    enabled: true, // Always enabled, handle missing instituteId inside the queryFn
    onError: (error: Error) => {
      console.error("Error fetching analytics data:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch analytics data",
        variant: "destructive",
      });
    },
  });
}