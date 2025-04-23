import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "./use-toast";
import { queryClient } from "@/lib/queryClient";
import { PAPER_STATUS } from "@/lib/constants";
import { useQuery, useMutation } from "@tanstack/react-query";

export interface QuestionPaper {
  id: number;
  instituteId: number;
  title: string;
  description?: string;
  examDate?: string;
  duration: number;
  totalMarks: number;
  createdBy: number;
  reviewedBy?: number;
  status: keyof typeof PAPER_STATUS;
  instructions?: string;
  subjectId?: number;
  templateId?: number;
  paperPdfUrl?: string;
  answerKeyPdfUrl?: string;
  solutionPdfUrl?: string;
  createdAt: string;
  updatedAt: string;
  settings?: {
    headerText?: string;
    footerText?: string;
    watermarkText?: string;
    difficultyDistribution?: { 
      easy: number; 
      medium: number; 
      hard: number; 
    };
    typeDistribution?: Record<string, number>;
    randomize?: boolean;
    showMarks?: boolean;
  };
}

export interface PaperQuestion {
  id: number;
  paperId: number;
  questionId: number;
  sectionName?: string;
  questionNumber?: number;
  marks: number;
  createdAt: string;
  question?: any;
}

export interface CreatePaperData {
  instituteId: number;
  title: string;
  description?: string;
  examDate?: Date;
  duration: number;
  totalMarks: number;
  subjectId: number;
  instructions?: string;
  templateId?: number;
  mode?: string; // 'auto' or 'manual'
  settings: {
    headerText?: string;
    footerText?: string;
    watermarkText?: string;
    difficultyDistribution: { 
      easy: number; 
      medium: number; 
      hard: number; 
    };
    typeDistribution: Record<string, number>;
    randomize: boolean;
    showMarks: boolean;
  };
  selectedQuestions?: number[];
  sectioning?: {
    useSections: boolean;
    sections?: {
      name: string;
      marks: number;
      questionTypes: string[];
    }[];
  };
}

export interface PaperTemplate {
  id: number;
  instituteId: number;
  name: string;
  description?: string;
  createdBy: number;
  subjectId?: number;
  duration: number;
  totalMarks: number;
  settings: {
    headerText?: string;
    footerText?: string;
    watermarkText?: string;
    difficultyDistribution?: { 
      easy: number; 
      medium: number; 
      hard: number; 
    };
    typeDistribution?: Record<string, number>;
    instructions?: string;
    sections?: {
      name: string;
      marks: number;
      questionTypes: string[];
    }[];
  };
  createdAt: string;
  updatedAt: string;
}

export function usePapers(initialFilters?: {
  instituteId?: number;
  subjectId?: number;
  status?: keyof typeof PAPER_STATUS;
}) {
  const [filters, setFilters] = useState<{
    instituteId?: number;
    subjectId?: number;
    status?: keyof typeof PAPER_STATUS;
  }>(initialFilters || {});
  
  const [currentPaper, setCurrentPaper] = useState<QuestionPaper | null>(null);
  const [paperQuestions, setPaperQuestions] = useState<PaperQuestion[]>([]);
  const [templates, setTemplates] = useState<PaperTemplate[]>([]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const { toast } = useToast();

  // Create query key based on filters
  const createQueryKey = (filters: any) => {
    const key = ['/api/question-papers'];
    if (filters?.instituteId) key.push(`instituteId=${filters.instituteId}`);
    if (filters?.subjectId) key.push(`subjectId=${filters.subjectId}`);
    if (filters?.status) key.push(`status=${filters.status}`);
    return key;
  };

  // Use TanStack Query for papers
  const papersQuery = useQuery({
    queryKey: createQueryKey(filters),
    queryFn: async () => {
      if (!filters.instituteId) return { papers: [] };
      
      let url = "/api/question-papers?";
      const queryParams = new URLSearchParams();
      
      if (filters.instituteId) queryParams.append("instituteId", filters.instituteId.toString());
      if (filters.subjectId) queryParams.append("subjectId", filters.subjectId.toString());
      if (filters.status) queryParams.append("status", filters.status);
      
      url += queryParams.toString();
      
      try {
        const response = await apiRequest("GET", url);
        const data = await response.json();
        return data;
      } catch (error: any) {
        console.error("Failed to fetch papers:", error);
        toast({
          title: "Error",
          description: error.message || "Failed to fetch papers",
          variant: "destructive",
        });
        throw error;
      }
    },
    enabled: !!filters.instituteId, // Only run query if instituteId is provided
    staleTime: 30000, // 30 seconds
  });

  const getPapers = async (newFilters: {
    instituteId?: number;
    subjectId?: number;
    status?: keyof typeof PAPER_STATUS;
  }) => {
    setFilters(newFilters);
  };

  // Paper details query
  const paperDetailsQuery = (paperId?: number) => 
    useQuery({
      queryKey: paperId ? [`/api/question-papers/${paperId}`] : [],
      queryFn: async () => {
        if (!paperId) return { paper: null, paperQuestions: [] };
        
        try {
          const response = await apiRequest("GET", `/api/question-papers/${paperId}`);
          const data = await response.json();
          setCurrentPaper(data.paper);
          setPaperQuestions(data.paperQuestions);
          return data;
        } catch (error: any) {
          console.error("Error fetching paper details:", error);
          toast({
            title: "Error",
            description: error.message || "Failed to fetch paper details",
            variant: "destructive",
          });
          throw error;
        }
      },
      enabled: !!paperId
    });
  
  const getPaperDetails = async (paperId: number) => {
    try {
      const data = await queryClient.fetchQuery({
        queryKey: [`/api/question-papers/${paperId}`],
        queryFn: async () => {
          const response = await apiRequest("GET", `/api/question-papers/${paperId}`);
          return response.json();
        }
      });
      
      setCurrentPaper(data.paper);
      setPaperQuestions(data.paperQuestions);
      return data;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch paper details",
        variant: "destructive",
      });
      return null;
    }
  };

  // Create paper mutation
  const createPaperMutation = useMutation({
    mutationFn: async (paperData: CreatePaperData) => {
      console.log("Creating paper with data:", JSON.stringify(paperData, null, 2));
      
      // Validation
      if (!paperData.instituteId) throw new Error("Institute ID is required");
      if (!paperData.subjectId) throw new Error("Subject ID is required");
      if (!paperData.title) throw new Error("Paper title is required");
      
      const response = await apiRequest("POST", "/api/question-papers", paperData);
      
      // Log the raw response before parsing
      console.log("API response status:", response.status);
      
      const responseText = await response.text();
      console.log("API response text:", responseText);
      
      try {
        return JSON.parse(responseText);
      } catch (parseError) {
        console.error("Error parsing JSON response:", parseError);
        throw new Error("Invalid JSON response from server");
      }
    },
    onSuccess: () => {
      // Invalidate papers query cache
      queryClient.invalidateQueries({ queryKey: ['/api/question-papers'] });
      toast({
        title: "Success",
        description: "Paper created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Error creating paper:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create paper",
        variant: "destructive",
      });
    }
  });
  
  const createPaper = async (paperData: CreatePaperData) => {
    try {
      const result = await createPaperMutation.mutateAsync(paperData);
      return result.paper;
    } catch (error) {
      throw error;
    }
  };

  const updatePaperStatus = async (paperId: number, status: keyof typeof PAPER_STATUS) => {
    try {
      const response = await apiRequest("PUT", `/api/question-papers/${paperId}/status`, { status });
      const data = await response.json();
      
      // Invalidate papers query cache
      queryClient.invalidateQueries({ queryKey: ['/api/question-papers'] });
      queryClient.invalidateQueries({ queryKey: [`/api/question-papers/${paperId}`] });
      
      return data.paper;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to update paper status";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const generatePdf = async (paperId: number, type: 'paper' | 'answer_key' | 'solution') => {
    setIsGeneratingPdf(true);
    try {
      // This will trigger a file download
      window.open(`/api/question-papers/${paperId}/generate-pdf?type=${type}`, '_blank');
      
      // Invalidate the paper details to refresh PDF URLs
      queryClient.invalidateQueries({ queryKey: [`/api/question-papers/${paperId}`] });
      
      toast({
        title: "Success",
        description: `${type.replace('_', ' ').charAt(0).toUpperCase() + type.replace('_', ' ').slice(1)} PDF generated successfully!`,
      });
    } catch (error: any) {
      const errorMessage = error.message || `Failed to generate ${type} PDF`;
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const getTemplates = async (instituteId: number) => {
    try {
      const response = await apiRequest("GET", `/api/paper-templates?instituteId=${instituteId}`);
      const data = await response.json();
      setTemplates(data.templates);
      return data.templates;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch templates",
        variant: "destructive",
      });
      return [];
    }
  };

  const createTemplate = async (templateData: {
    instituteId: number;
    name: string;
    description?: string;
    subjectId?: number;
    duration: number;
    totalMarks: number;
    settings: {
      headerText?: string;
      footerText?: string;
      watermarkText?: string;
      difficultyDistribution: { 
        easy: number; 
        medium: number; 
        hard: number; 
      };
      typeDistribution: Record<string, number>;
      instructions?: string;
      sections?: {
        name: string;
        marks: number;
        questionTypes: string[];
      }[];
    };
  }) => {
    try {
      const response = await apiRequest("POST", "/api/paper-templates", templateData);
      const data = await response.json();
      
      // Invalidate templates query cache
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      
      return data.template;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create template";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  return {
    papers: papersQuery.data?.papers || [],
    currentPaper,
    paperQuestions,
    templates,
    isLoading: papersQuery.isLoading,
    isLoadingDetails: false,
    isCreating: createPaperMutation.isPending,
    isGeneratingPdf,
    getPapers,
    getPaperDetails,
    createPaper,
    updatePaperStatus,
    generatePdf,
    getTemplates,
    createTemplate,
  };
}
