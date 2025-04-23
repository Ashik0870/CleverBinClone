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
      const response = await apiRequest(`/api/paper-templates?instituteId=${instituteId}`);
      const data = await response.json();
      setTemplates(data.templates || []);
      return data.templates;
    } catch (error) {
      console.error('Error fetching templates:', error);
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

  // Get a single template query
  const getTemplateQuery = (id: number) => {
    return useQuery({
      queryKey: ['/api/paper-templates', id],
      queryFn: async () => {
        const response = await apiRequest(`/api/paper-templates/${id}`);
        const data = await response.json();
        return data.template;
      },
      enabled: !!id
    });
  };

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: CreateTemplateData) => {
      const response = await apiRequest({
        method: 'POST',
        url: '/api/paper-templates',
        data: templateData,
      });
      const data = await response.json();
      return data.template;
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
      const response = await apiRequest(`/direct-templates?instituteId=${instituteId}`);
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
      queryKey: ['/direct-templates', id],
      queryFn: async () => {
        const response = await apiRequest(`/direct-templates/${id}`);
        const data = await response.json();
        return data.template;
      },
      enabled: !!id
    });
  };

  // Create template using direct API
  const createTemplateDirectMutation = useMutation({
    mutationFn: async (templateData: CreateTemplateData) => {
      const response = await apiRequest({
        method: 'POST',
        url: '/direct-templates',
        data: templateData,
      });
      const data = await response.json();
      return data.template;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/direct-templates'] });
    },
  });

  // Update template using direct API 
  const updateTemplateDirectMutation = useMutation({
    mutationFn: async (templateData: UpdateTemplateData) => {
      const { id, ...updateData } = templateData;
      const response = await apiRequest({
        method: 'PATCH',
        url: `/direct-templates/${id}`,
        data: updateData,
      });
      const data = await response.json();
      return data.template;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/direct-templates'] });
      queryClient.invalidateQueries({ queryKey: ['/direct-templates', variables.id] });
    },
  });

  // Delete template using direct API
  const deleteTemplateDirectMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest({
        method: 'DELETE',
        url: `/direct-templates/${id}`
      });
      const data = await response.json();
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/direct-templates'] });
    },
  });

  // Helper functions to simplify the API
  const createTemplate = async (templateData: CreateTemplateData) => {
    return await createTemplateMutation.mutateAsync(templateData);
  };

  const updateTemplate = async (templateData: UpdateTemplateData) => {
    return await updateTemplateMutation.mutateAsync(templateData);
  };

  const deleteTemplate = async (id: number) => {
    return await deleteTemplateMutation.mutateAsync(id);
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