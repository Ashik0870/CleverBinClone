import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { PaperTemplate } from '@shared/schema';

// Type for template data passed to create/update functions
export type CreateTemplateData = {
  instituteId: number;
  name: string;
  description?: string;
  subjectId?: number;
  duration: number;
  totalMarks: number;
  createdBy: number; // Adding required createdBy field that references a user ID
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
    instructions?: string;
    sections?: Array<{
      name: string;
      marks: number;
      questionTypes: string[];
    }>;
  };
};

export type UpdateTemplateData = CreateTemplateData & {
  id: number;
};

// Re-export PaperTemplate type from the schema
export type { PaperTemplate };

export function useTemplates() {
  const [templates, setTemplates] = useState<PaperTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Get templates query
  const getTemplates = async (instituteId: number) => {
    setIsLoading(true);
    try {
      try {
        // First try regular API
        const response = await apiRequest(`/api/paper-templates?instituteId=${instituteId}`);
        const data = await response.json();
        setTemplates(data.templates || []);
        return data.templates;
      } catch (error) {
        // If regular API fails, try direct SQL API
        console.log("Regular API failed, trying direct SQL API for templates");
        const directResponse = await fetch(`/direct-sql-api/direct-templates?instituteId=${instituteId}`);
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        setTemplates(directData.templates || []);
        return directData.templates;
      }
    } catch (error: any) {
      console.error('Both APIs failed for templates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load templates. Please try again later.',
        variant: 'destructive',
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Get a single template query
  const getTemplateQuery = (id: number) => {
    return useQuery({
      queryKey: ['/api/paper-templates', id],
      queryFn: async () => {
        try {
          // First try regular API
          const response = await apiRequest(`/api/paper-templates/${id}`);
          const data = await response.json();
          return data.template;
        } catch (error) {
          // If regular API fails, try direct SQL API
          console.log("Regular API failed, trying direct SQL API for template", id);
          const directResponse = await fetch(`/direct-sql-api/direct-templates/${id}`);
          if (!directResponse.ok) {
            throw new Error(`HTTP error! status: ${directResponse.status}`);
          }
          const directData = await directResponse.json();
          return directData.template;
        }
      },
      enabled: !!id
    });
  };

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: CreateTemplateData) => {
      console.log("Sending template data to API:", JSON.stringify(templateData));
      try {
        const response = await apiRequest({
          method: 'POST',
          url: '/api/paper-templates',
          data: templateData,
        });
        const data = await response.json();
        if (response.ok) {
          return data.template;
        } else {
          console.error("API error response:", data);
          throw new Error(data.message || "Failed to create template");
        }
      } catch (error) {
        console.error("Error creating template:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
    },
  });

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: async (templateData: UpdateTemplateData) => {
      const { id, ...updateData } = templateData;
      const response = await apiRequest({
        method: 'PATCH',
        url: `/api/paper-templates/${id}`,
        data: updateData,
      });
      const data = await response.json();
      return data.template;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates', variables.id] });
    },
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest({
        method: 'DELETE',
        url: `/api/paper-templates/${id}`
      });
      const data = await response.json();
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
    },
  });

  // Direct API functions (used when authenticated API fails)
  // Get templates from direct API
  const getTemplatesDirect = async (instituteId: number) => {
    setIsLoading(true);
    try {
      const response = await apiRequest(`/direct-sql-api/direct-templates?instituteId=${instituteId}`);
      const data = await response.json();
      setTemplates(data.templates || []);
      return data.templates;
    } catch (error) {
      console.error('Error fetching templates from direct API:', error);
      toast({
        title: 'Error',
        description: 'Failed to load templates',
        variant: 'destructive',
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Get a single template query from direct API
  const getTemplateDirectQuery = (id: number) => {
    return useQuery({
      queryKey: ['/direct-sql-api/direct-templates', id],
      queryFn: async () => {
        const response = await apiRequest(`/direct-sql-api/direct-templates/${id}`);
        const data = await response.json();
        return data.template;
      },
      enabled: !!id
    });
  };

  // Create template using direct API
  const createTemplateDirectMutation = useMutation({
    mutationFn: async (templateData: CreateTemplateData) => {
      console.log("Sending template data to Direct API:", JSON.stringify(templateData));
      try {
        const response = await apiRequest({
          method: 'POST',
          url: '/direct-sql-api/direct-templates',
          data: templateData,
        });
        const data = await response.json();
        if (response.ok) {
          console.log("Direct API success response:", data);
          return data.template;
        } else {
          console.error("Direct API error response:", data);
          throw new Error(data.message || "Failed to create template via direct API");
        }
      } catch (error) {
        console.error("Error creating template via direct API:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/direct-sql-api/direct-templates'] });
    },
  });

  // Update template using direct API 
  const updateTemplateDirectMutation = useMutation({
    mutationFn: async (templateData: UpdateTemplateData) => {
      const { id, ...updateData } = templateData;
      const response = await apiRequest({
        method: 'PATCH',
        url: `/direct-sql-api/direct-templates/${id}`,
        data: updateData,
      });
      const data = await response.json();
      return data.template;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/direct-sql-api/direct-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/direct-sql-api/direct-templates', variables.id] });
    },
  });

  // Delete template using direct API
  const deleteTemplateDirectMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest({
        method: 'DELETE',
        url: `/direct-sql-api/direct-templates/${id}`
      });
      const data = await response.json();
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/direct-sql-api/direct-templates'] });
    },
  });

  // Helper functions to simplify the API
  const createTemplate = async (templateData: CreateTemplateData) => {
    try {
      // First try regular API
      return await createTemplateMutation.mutateAsync(templateData);
    } catch (error) {
      console.log("Regular API failed for create, trying direct SQL API", error);
      // If regular API fails, try direct SQL API
      try {
        return await createTemplateDirectMutation.mutateAsync(templateData);
      } catch (directError) {
        console.error("Both APIs failed for create template:", directError);
        throw directError;
      }
    }
  };

  const updateTemplate = async (templateData: UpdateTemplateData) => {
    try {
      // First try regular API
      return await updateTemplateMutation.mutateAsync(templateData);
    } catch (error) {
      console.log("Regular API failed for update, trying direct SQL API", error);
      // If regular API fails, try direct SQL API
      try {
        return await updateTemplateDirectMutation.mutateAsync(templateData);
      } catch (directError) {
        console.error("Both APIs failed for update template:", directError);
        throw directError;
      }
    }
  };

  const deleteTemplate = async (id: number) => {
    try {
      // First try regular API
      return await deleteTemplateMutation.mutateAsync(id);
    } catch (error) {
      console.log("Regular API failed for delete, trying direct SQL API", error);
      // If regular API fails, try direct SQL API
      try {
        return await deleteTemplateDirectMutation.mutateAsync(id);
      } catch (directError) {
        console.error("Both APIs failed for delete template:", directError);
        throw directError;
      }
    }
  };

  return {
    // State
    templates,
    isLoading,
    
    // Regular API functions
    getTemplates,
    getTemplate: getTemplateQuery,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    
    // Direct API functions
    getTemplatesDirect,
    getTemplateDirect: getTemplateDirectQuery,
    createTemplateDirect: createTemplateDirectMutation,
    updateTemplateDirect: updateTemplateDirectMutation,
    deleteTemplateDirect: deleteTemplateDirectMutation,
  };
}