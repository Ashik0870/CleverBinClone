import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export function useStudentAnalytics() {
  // Get detailed analytics for a specific student
  const getStudentPerformance = (studentId: number) => {
    return useQuery({
      queryKey: ['/api/analytics/student', studentId],
      queryFn: async () => {
        if (!studentId) return null;
        const res = await apiRequest('GET', `/api/analytics/student/${studentId}`);
        if (!res.ok) throw new Error('Failed to fetch student performance data');
        return await res.json();
      },
      enabled: !!studentId,
    });
  };

  // Get analytics for a specific paper
  const getPaperAnalytics = (paperId: number) => {
    return useQuery({
      queryKey: ['/api/analytics/paper', paperId],
      queryFn: async () => {
        if (!paperId) return null;
        const res = await apiRequest('GET', `/api/analytics/paper/${paperId}`);
        if (!res.ok) throw new Error('Failed to fetch paper analytics');
        return await res.json();
      },
      enabled: !!paperId,
    });
  };

  // Get institute-wide analytics
  const getInstituteAnalytics = (instituteId: number) => {
    return useQuery({
      queryKey: ['/api/analytics/institute', instituteId],
      queryFn: async () => {
        if (!instituteId) return null;
        const res = await apiRequest('GET', `/api/analytics/institute/${instituteId}`);
        if (!res.ok) throw new Error('Failed to fetch institute analytics');
        return await res.json();
      },
      enabled: !!instituteId,
    });
  };

  // Get dashboard analytics
  const getDashboardAnalytics = (instituteId: number) => {
    return useQuery({
      queryKey: ['/api/analytics/dashboard', instituteId],
      queryFn: async () => {
        if (!instituteId) return null;
        const res = await apiRequest('GET', `/api/analytics/dashboard/${instituteId}`);
        if (!res.ok) throw new Error('Failed to fetch dashboard analytics');
        return await res.json();
      },
      enabled: !!instituteId,
    });
  };

  // Grade a response manually (for subjective answers)
  const gradeResponseMutation = useMutation({
    mutationFn: async ({ responseId, score, feedback }: { responseId: number, score: number, feedback?: string }) => {
      const res = await apiRequest('POST', `/api/analytics/grade/${responseId}`, { score, feedback });
      if (!res.ok) throw new Error('Failed to grade response');
      return await res.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/student/attempts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/student'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/paper'] });
    },
  });

  return {
    getStudentPerformance,
    getPaperAnalytics,
    getInstituteAnalytics,
    getDashboardAnalytics,
    gradeResponseMutation,
  };
}