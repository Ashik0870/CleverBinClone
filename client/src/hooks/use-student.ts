import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export interface StudentAttempt {
  id: number;
  studentId: number;
  paperId: number;
  instituteId: number;
  status: "STARTED" | "IN_PROGRESS" | "COMPLETED" | "TIMED_OUT";
  startTime: string;
  endTime?: string;
  totalScore?: number;
  maxScore: number;
  createdAt: string;
  updatedAt: string;
  paperTitle?: string;
  paperSubjectId?: number;
}

export interface StudentResponse {
  id: number;
  attemptId: number;
  questionId: number;
  response?: string;
  isCorrect?: boolean;
  score?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaperQuestion {
  id: number;
  text: string;
  type: string;
  options?: { [key: string]: string };
  marks: number;
  difficulty: string;
  sectionId: number;
  order: number;
}

export interface Paper {
  id: number;
  title: string;
  instituteId: number;
  subjectId: number;
  createdBy: number;
  status: string;
  type: string;
  duration: number;
  totalMarks: number;
  settings?: any;
  createdAt: string;
  updatedAt: string;
}

export interface PaperWithQuestions {
  paper: Paper;
  sections: { [key: string]: PaperQuestion[] };
}

export interface AttemptWithResponses {
  attempt: StudentAttempt;
  responses: StudentResponse[];
}

export interface SubmitResponseData {
  attemptId: number;
  questionId: number;
  response: string;
}

export interface StudentPerformance {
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

// Hook for accessing student functionality
export function useStudent() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Get available papers for the student
  const { data: availablePapers, isLoading: isPapersLoading } = useQuery<{ papers: Paper[] }>({
    queryKey: ["/api/student/papers"],
    queryFn: ({ signal }) => apiRequest("GET", "/api/student/papers", null, { signal }),
    enabled: !!user && user?.role === "STUDENT",
  });
  
  // Get paper details with questions
  const getPaper = (paperId: number) => {
    return useQuery<PaperWithQuestions>({
      queryKey: ["/api/student/papers", paperId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/student/papers/${paperId}`, null, { signal }),
      enabled: !!paperId && !!user && user?.role === "STUDENT",
    });
  };
  
  // Get student's attempts
  const { data: studentAttempts, isLoading: isAttemptsLoading, refetch: refetchAttempts } = useQuery<{ attempts: StudentAttempt[] }>({
    queryKey: ["/api/student/attempts"],
    queryFn: ({ signal }) => apiRequest("GET", "/api/student/attempts", null, { signal }),
    enabled: !!user && user?.role === "STUDENT",
  });
  
  // Get a specific attempt with responses
  const getAttempt = (attemptId: number) => {
    return useQuery<AttemptWithResponses>({
      queryKey: ["/api/student/attempts", attemptId],
      queryFn: ({ signal }) => apiRequest("GET", `/api/student/attempts/${attemptId}`, null, { signal }),
      enabled: !!attemptId && !!user && user?.role === "STUDENT",
    });
  };
  
  // Start a new attempt
  const startAttemptMutation = useMutation({
    mutationFn: async (paperId: number) => {
      const res = await apiRequest("POST", "/api/student/attempts", {
        paperId,
        status: "STARTED",
      });
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/attempts"] });
      toast({
        title: "Quiz Started",
        description: "You have successfully started the quiz. Good luck!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start quiz",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Submit a response to a question
  const submitResponseMutation = useMutation({
    mutationFn: async (data: SubmitResponseData) => {
      const res = await apiRequest("POST", "/api/student/responses", data);
      return res;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/attempts", variables.attemptId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to submit response",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Submit the entire attempt (finish the quiz)
  const submitAttemptMutation = useMutation({
    mutationFn: async (attemptId: number) => {
      const res = await apiRequest("POST", `/api/student/attempts/${attemptId}/submit`);
      return res;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/attempts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/attempts", variables] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/analytics"] });
      toast({
        title: "Quiz Submitted",
        description: "Your quiz has been submitted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to submit quiz",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Get student performance analytics
  const { data: performance, isLoading: isPerformanceLoading } = useQuery<StudentPerformance>({
    queryKey: ["/api/student/analytics"],
    queryFn: ({ signal }) => apiRequest("GET", "/api/student/analytics", null, { signal }),
    enabled: !!user && user?.role === "STUDENT",
  });
  
  return {
    availablePapers: availablePapers?.papers || [],
    isPapersLoading,
    getPaper,
    studentAttempts: studentAttempts?.attempts || [],
    isAttemptsLoading,
    refetchAttempts,
    getAttempt,
    startAttemptMutation,
    submitResponseMutation,
    submitAttemptMutation,
    performance,
    isPerformanceLoading,
  };
}