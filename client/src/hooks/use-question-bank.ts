import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function useQuestionBank() {
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);

  // Fetch all subjects for an institute
  const { isLoading: isLoadingSubjects, refetch: refetchSubjects } = useQuery({
    queryKey: ['/api/subjects'],
    enabled: false,
    onSuccess: (data: any) => {
      setSubjects(data.subjects || []);
    },
    onError: (error: any) => {
      toast({
        title: "Error loading subjects",
        description: error.message || "Failed to load subjects",
        variant: "destructive",
      });
    }
  });

  // Use React Query pattern for subjects
  const [lastInstituteId, setLastInstituteId] = useState<number | null>(null);
  
  const subjectsQuery = useQuery({
    queryKey: ['subjects', lastInstituteId],
    queryFn: async () => {
      if (!lastInstituteId) return [];
      console.log("Getting subjects for institute ID:", lastInstituteId);
      
      try {
        // Use direct SQL API for testing
        const response = await fetch(`/direct-sql-api/direct-subjects?instituteId=${lastInstituteId}`);
        const data = await response.json();
        return data.success && data.subjects ? data.subjects : [];
      } catch (error) {
        console.error("Error fetching subjects:", error);
        return [];
      }
    },
    enabled: !!lastInstituteId
  });
  
  // Function to trigger subjects loading
  const getSubjects = (instituteId: number) => {
    setLastInstituteId(instituteId);
  };

  // Create a new subject
  const { mutateAsync: createSubject, isPending: isCreatingSubject } = useMutation({
    mutationFn: (subjectData: any) => {
      return apiRequest({
        method: 'POST',
        url: '/api/subjects',
        data: subjectData,
      });
    },
    onSuccess: () => {
      // Invalidate and reload
      queryClient.invalidateQueries({ queryKey: ['/api/subjects'] });
    },
  });

  // Fetch all chapters for a subject
  const { isLoading: isLoadingChapters, refetch: refetchChapters } = useQuery({
    queryKey: ['/api/chapters'],
    enabled: false,
    onSuccess: (data: any) => {
      setChapters(data.chapters || []);
    },
    onError: (error: any) => {
      toast({
        title: "Error loading chapters",
        description: error.message || "Failed to load chapters",
        variant: "destructive",
      });
    }
  });

  const getChapters = async (subjectId: number) => {
    return queryClient.fetchQuery({
      queryKey: ['/api/chapters', { subjectId }],
      queryFn: async () => {
        const response = await apiRequest(`/api/chapters?subjectId=${subjectId}`);
        return response.json();
      },
      staleTime: 10 * 60 * 1000, // 10 minutes
    }).then((data: any) => {
      setChapters(data.chapters || []);
      return data.chapters || [];
    });
  };

  // Create a new chapter
  const { mutateAsync: createChapter, isPending: isCreatingChapter } = useMutation({
    mutationFn: (chapterData: any) => {
      return apiRequest({
        method: 'POST',
        url: '/api/chapters',
        data: chapterData,
      });
    },
    onSuccess: () => {
      // Invalidate and reload
      queryClient.invalidateQueries({ queryKey: ['/api/chapters'] });
    },
  });

  // Fetch all topics for a chapter
  const { isLoading: isLoadingTopics, refetch: refetchTopics } = useQuery({
    queryKey: ['/api/topics'],
    enabled: false,
    onSuccess: (data: any) => {
      setTopics(data.topics || []);
    },
    onError: (error: any) => {
      toast({
        title: "Error loading topics",
        description: error.message || "Failed to load topics",
        variant: "destructive",
      });
    }
  });

  const getTopics = async (chapterId: number) => {
    return queryClient.fetchQuery({
      queryKey: ['/api/topics', { chapterId }],
      queryFn: async () => {
        const response = await apiRequest(`/api/topics?chapterId=${chapterId}`);
        return response.json();
      },
      staleTime: 10 * 60 * 1000, // 10 minutes
    }).then((data: any) => {
      setTopics(data.topics || []);
      return data.topics || [];
    });
  };

  // Create a new topic
  const { mutateAsync: createTopic, isPending: isCreatingTopic } = useMutation({
    mutationFn: (topicData: any) => {
      return apiRequest({
        method: 'POST',
        url: '/api/topics',
        data: topicData,
      });
    },
    onSuccess: () => {
      // Invalidate and reload
      queryClient.invalidateQueries({ queryKey: ['/api/topics'] });
    },
  });

  // Fetch questions with filters
  const { isLoading: isLoadingQuestions, refetch: refetchQuestions } = useQuery({
    queryKey: ['/api/questions'],
    enabled: false,
    onSuccess: (data: any) => {
      setQuestions(data.questions || []);
    },
    onError: (error: any) => {
      toast({
        title: "Error loading questions",
        description: error.message || "Failed to load questions",
        variant: "destructive",
      });
    }
  });

  // Use React Query pattern for questions
  const [questionFilters, setQuestionFilters] = useState<{
    instituteId?: number;
    subjectId?: number;
    chapterId?: number;
    topicId?: number;
    type?: string;
    difficulty?: string;
  } | null>(null);
  
  const questionsQuery = useQuery({
    queryKey: ['questions', questionFilters],
    queryFn: async () => {
      if (!questionFilters) return [];
      
      const queryParams = new URLSearchParams();
      
      if (questionFilters.instituteId) queryParams.append('instituteId', questionFilters.instituteId.toString());
      if (questionFilters.subjectId) queryParams.append('subjectId', questionFilters.subjectId.toString());
      if (questionFilters.chapterId) queryParams.append('chapterId', questionFilters.chapterId.toString());
      if (questionFilters.topicId) queryParams.append('topicId', questionFilters.topicId.toString());
      if (questionFilters.type) queryParams.append('type', questionFilters.type);
      if (questionFilters.difficulty) queryParams.append('difficulty', questionFilters.difficulty);
      
      console.log("Getting questions with filters:", questionFilters);
      
      try {
        // Use direct SQL API for testing
        const response = await fetch(`/direct-sql-api/direct-questions?${queryParams.toString()}`);
        const data = await response.json();
        
        return data.success && data.questions ? data.questions : [];
      } catch (error) {
        console.error("Error fetching questions:", error);
        return [];
      }
    },
    enabled: !!questionFilters
  });
  
  // Function to trigger questions loading
  const getQuestions = (filters: {
    instituteId?: number;
    subjectId?: number;
    chapterId?: number;
    topicId?: number;
    type?: string;
    difficulty?: string;
  }) => {
    setQuestionFilters(filters);
  };

  // Get a single question by ID
  const getQuestion = async (id: number) => {
    try {
      console.log(`Getting question with ID: ${id}`);
      // Use direct SQL API endpoint for testing
      const response = await fetch(`/direct-sql-api/direct-questions/${id}`);
      const data = await response.json();
      console.log("Direct API Response for single question:", data);
      
      if (data.success && data.question) {
        return data.question;
      } else {
        console.error(`Failed to get question with ID ${id}:`, data);
        throw new Error(data.message || "Failed to get question");
      }
    } catch (error) {
      console.error(`Error fetching question with ID ${id}:`, error);
      throw error;
    }
  };

  // Create a new question
  const { mutateAsync: createQuestion, isPending: isCreatingQuestion } = useMutation({
    mutationFn: async (questionData: any) => {
      try {
        // Use direct SQL API for testing
        const response = await fetch('/direct-sql-api/direct-questions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(questionData),
        });
        const result = await response.json();
        if (!result.success) {
          throw new Error(result.message || "Failed to create question");
        }
        return result;
      } catch (error) {
        console.error('Error creating question:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate and reload questions
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      console.log("Question created successfully");
    },
    onError: (error) => {
      console.error("Error in create mutation:", error);
    }
  });

  // Update an existing question
  const { mutateAsync: updateQuestionMutation, isPending: isUpdatingQuestion } = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      try {
        // Use direct SQL API for testing
        console.log(`Updating question with ID: ${id}`, data);
        const response = await fetch(`/direct-sql-api/direct-questions/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        const result = await response.json();
        if (!result.success) {
          throw new Error(result.message || "Failed to update question");
        }
        return result;
      } catch (error) {
        console.error(`Error updating question with ID ${id}:`, error);
        throw error;
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate and reload questions
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      console.log("Question updated successfully");
    },
    onError: (error) => {
      console.error("Error in update mutation:", error);
    }
  });
  
  // Wrapper function to make the API easier to use
  const updateQuestion = async (id: number, data: any) => {
    return updateQuestionMutation({ id, data });
  };
  
  // Delete an existing question
  const { mutateAsync: deleteQuestionMutation, isPending: isDeletingQuestion } = useMutation({
    mutationFn: async (id: number) => {
      try {
        // Use direct SQL API for testing
        const response = await fetch(`/direct-sql-api/direct-questions/${id}`, {
          method: 'DELETE',
        });
        return await response.json();
      } catch (error) {
        console.error('Error deleting question:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate and reload questions
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      console.log("Question deleted successfully");
    },
    onError: (error) => {
      console.error("Error in delete mutation:", error);
    }
  });
  
  // Wrapper function to make the API easier to use
  const deleteQuestion = async (id: number) => {
    console.log(`Deleting question with ID: ${id}`);
    return deleteQuestionMutation(id);
  };

  return {
    // Subjects
    subjects: subjectsQuery.data || [],
    getSubjects,
    createSubject,
    isLoadingSubjects: subjectsQuery.isLoading,
    isCreatingSubject,
    subjectsQuery,
    
    // Chapters
    chapters,
    getChapters,
    createChapter,
    isLoadingChapters,
    isCreatingChapter,
    
    // Topics
    topics,
    getTopics,
    createTopic,
    isLoadingTopics,
    isCreatingTopic,
    
    // Questions
    questions: questionsQuery.data || [],
    getQuestions,
    getQuestion,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    isLoadingQuestions: questionsQuery.isLoading,
    isCreatingQuestion,
    isUpdatingQuestion,
    isDeletingQuestion,
    questionsQuery,
  };
}