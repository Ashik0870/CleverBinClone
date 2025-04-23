import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export interface SubmitResponseData {
  attemptId: number;
  questionId: number;
  response: string;
}

export function useStudent() {
  // Get available papers for a student
  const { data: papersResponse, isLoading: isPapersLoading, error: papersError } = useQuery({
    queryKey: ['/api/student/papers'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/student/papers');
      if (!res.ok) throw new Error('Failed to fetch available papers');
      return await res.json();
    },
  });
  
  // Extract the papers array from the response
  const availablePapers = papersResponse?.papers || [];

  // Get a specific paper with questions
  const getPaper = (paperId: number) => {
    return useQuery({
      queryKey: ['/api/student/papers', paperId],
      queryFn: async () => {
        if (!paperId) return null;
        const res = await apiRequest('GET', `/api/student/papers/${paperId}`);
        if (!res.ok) throw new Error('Failed to fetch paper details');
        return await res.json();
      },
      enabled: !!paperId,
    });
  };

  // Start a new attempt for a specific paper
  const startAttemptMutation = useMutation({
    mutationFn: async (paperId: number) => {
      const res = await apiRequest('POST', '/api/student/attempts', { paperId });
      if (!res.ok) throw new Error('Failed to start attempt');
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/student/attempts'] });
    },
  });

  // Get a specific attempt with responses
  const getAttempt = (attemptId: number) => {
    return useQuery({
      queryKey: ['/api/student/attempts', attemptId],
      queryFn: async () => {
        if (!attemptId) return null;
        const res = await apiRequest('GET', `/api/student/attempts/${attemptId}`);
        if (!res.ok) throw new Error('Failed to fetch attempt details');
        return await res.json();
      },
      enabled: !!attemptId,
    });
  };

  // Submit a response for a question
  const submitResponseMutation = useMutation({
    mutationFn: async (responseData: SubmitResponseData) => {
      const res = await apiRequest('POST', '/api/student/responses', responseData);
      if (!res.ok) throw new Error('Failed to submit response');
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/student/attempts', variables.attemptId] });
    },
  });

  // Submit a completed attempt
  const submitAttemptMutation = useMutation({
    mutationFn: async (attemptId: number) => {
      const res = await apiRequest('POST', `/api/student/attempts/${attemptId}/submit`);
      if (!res.ok) throw new Error('Failed to submit attempt');
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/student/attempts', variables] });
      queryClient.invalidateQueries({ queryKey: ['/api/student/analytics'] });
    },
  });

  // Get student attempts
  const { data: attemptsResponse, isLoading: isAttemptsLoading, error: attemptsError } = useQuery({
    queryKey: ['/api/student/attempts'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/student/attempts');
      if (!res.ok) throw new Error('Failed to fetch student attempts');
      return await res.json();
    },
  });
  
  // Extract the attempts array from the response
  const studentAttempts = attemptsResponse?.attempts || [];

  // Get student performance analytics
  const { data: performance = null, isLoading: isPerformanceLoading, error: performanceError } = useQuery({
    queryKey: ['/api/student/analytics'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/student/analytics');
      if (!res.ok) throw new Error('Failed to fetch student analytics');
      return await res.json();
    },
  });

  return {
    // Queries
    availablePapers,
    isPapersLoading,
    papersError,
    getPaper,
    studentAttempts,
    isAttemptsLoading,
    attemptsError,
    getAttempt,
    performance,
    isPerformanceLoading,
    performanceError,

    // Mutations
    startAttemptMutation,
    submitResponseMutation,
    submitAttemptMutation,
  };
}