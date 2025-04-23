import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export interface StudentPerformanceByInstitute {
  totalStudents: number;
  totalAttempts: number;
  averageScore: number;
  studentPerformance: {
    studentId: number;
    studentName: string;
    totalAttempts: number;
    averageScore: number;
  }[];
}

export interface StudentPerformanceByPaper {
  paperTitle: string;
  totalAttempts: number;
  averageScore: number;
  attempts: {
    id: number;
    studentId: number;
    studentName: string;
    startTime: string;
    endTime?: string;
    score: number;
    maxScore: number;
    percentage: number;
  }[];
}

export interface DashboardAnalytics {
  totalStudents: number;
  totalPapers: number;
  totalAttempts: number;
  completedAttempts: number;
  averageAttemptCompletionRate: number;
  averagePerformance: number;
  recentAttempts: {
    id: number;
    studentId: number;
    studentName: string;
    paperId: number;
    paperTitle: string;
    subjectName: string;
    status: string;
    startTime: string;
    endTime?: string;
    totalScore?: number;
    maxScore: number;
    percentage: number;
  }[];
  subjectPerformance: {
    subjectId: number;
    subjectName: string;
    totalAttempts: number;
    averageScore: number;
  }[];
}

export interface StudentDetailedPerformance {
  student: {
    id: number;
    name: string;
    email: string;
    instituteId: number;
  };
  totalAttempts: number;
  averageScore: number;
  subjects: {
    subjectId: number;
    subjectName: string;
    totalAttempts: number;
    averageScore: number;
  }[];
  questionTypes: {
    [type: string]: {
      total: number;
      correct: number;
      percentage: number;
    };
  };
  recentAttempts: {
    id: number;
    paperId: number;
    paperTitle: string;
    subjectName: string;
    date: string;
    score: number;
    maxScore: number;
    percentage: number;
  }[];
}

export interface GradeResponseData {
  score: number;
  isCorrect: boolean;
}

// Hook for accessing student analytics functionality (for admin/faculty)
export function useStudentAnalytics() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Check if user has admin/faculty role
  const isAdminOrFaculty = user?.role === "SUPER_ADMIN" || user?.role === "INSTITUTE_ADMIN" || user?.role === "FACULTY";
  
  // Get analytics dashboard data for an institute
  const getDashboardAnalytics = (instituteId: number) => {
    return useQuery<DashboardAnalytics>({
      queryKey: ["/api/analytics/dashboard", instituteId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/analytics/dashboard/${instituteId}`, null, { signal }),
      enabled: !!instituteId && !!user && isAdminOrFaculty,
    });
  };
  
  // Get overall institute performance
  const getInstitutePerformance = (instituteId: number) => {
    return useQuery<StudentPerformanceByInstitute>({
      queryKey: ["/api/analytics/institute", instituteId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/analytics/institute/${instituteId}`, null, { signal }),
      enabled: !!instituteId && !!user && isAdminOrFaculty,
    });
  };
  
  // Get performance for a specific paper
  const getPaperPerformance = (paperId: number) => {
    return useQuery<StudentPerformanceByPaper>({
      queryKey: ["/api/analytics/paper", paperId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/analytics/paper/${paperId}`, null, { signal }),
      enabled: !!paperId && !!user && isAdminOrFaculty,
    });
  };
  
  // Get detailed performance for a specific student
  const getStudentPerformance = (studentId: number) => {
    return useQuery<StudentDetailedPerformance>({
      queryKey: ["/api/analytics/student", studentId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/analytics/student/${studentId}`, null, { signal }),
      enabled: !!studentId && !!user && isAdminOrFaculty,
    });
  };
  
  // Grade a student's response (for short answer questions)
  const gradeResponseMutation = useMutation({
    mutationFn: async ({ responseId, data }: { responseId: number; data: GradeResponseData }) => {
      const res = await apiRequest("POST", `/api/analytics/grade/${responseId}`, data);
      return res;
    },
    onSuccess: (_, variables) => {
      // Invalidate any relevant queries that might be affected by this change
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/paper"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/student"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard"] });
      
      toast({
        title: "Response Graded",
        description: "The student's response has been graded successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to grade response",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  return {
    getDashboardAnalytics,
    getInstitutePerformance,
    getPaperPerformance,
    getStudentPerformance,
    gradeResponseMutation,
  };
}