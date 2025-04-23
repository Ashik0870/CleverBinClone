import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';

// Template interface based on the schema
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

export interface CreateTemplateData {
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
}

export interface UpdateTemplateData extends Partial<CreateTemplateData> {
  id: number;
}

export function useTemplates() {
  const [templates, setTemplates] = useState<PaperTemplate[]>([]);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [isUpdatingTemplate, setIsUpdatingTemplate] = useState(false);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);

  // Fetch templates for an institute
  const { isLoading: isLoadingTemplates, refetch: refetchTemplates } = useQuery({
    queryKey: ['/api/paper-templates'],
    queryFn: async ({ queryKey }) => {
      const response = await apiRequest('GET', queryKey[0]);
      const data = await response.json();
      if (data.templates) {
        setTemplates(data.templates);
      }
      return data;
    },
  });

  // Fetch a single template by ID
  const getTemplate = async (id: number) => {
    try {
      const response = await apiRequest('GET', `/api/paper-templates/${id}`);
      const data = await response.json();
      return data.template;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch template',
        variant: 'destructive',
      });
      return null;
    }
  };

  // Create a new template
  const createTemplate = async (templateData: CreateTemplateData) => {
    setIsCreatingTemplate(true);
    try {
      const response = await apiRequest('POST', '/api/paper-templates', templateData);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create template');
      }

      // Invalidate the templates query to refetch the updated list
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      
      toast({
        title: 'Success',
        description: 'Template created successfully',
      });
      
      return data.template;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create template',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsCreatingTemplate(false);
    }
  };

  // Update an existing template
  const updateTemplate = async (templateData: UpdateTemplateData) => {
    setIsUpdatingTemplate(true);
    try {
      const response = await apiRequest('PATCH', `/api/paper-templates/${templateData.id}`, templateData);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update template');
      }

      // Invalidate the templates query to refetch the updated list
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      
      toast({
        title: 'Success',
        description: 'Template updated successfully',
      });
      
      return data.template;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update template',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsUpdatingTemplate(false);
    }
  };

  // Delete a template
  const deleteTemplate = async (id: number) => {
    setIsDeletingTemplate(true);
    try {
      const response = await apiRequest('DELETE', `/api/paper-templates/${id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete template');
      }

      // Invalidate the templates query to refetch the updated list
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      
      toast({
        title: 'Success',
        description: 'Template deleted successfully',
      });
      
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete template',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsDeletingTemplate(false);
    }
  };

  // Create a direct API endpoint for template operations without authentication (for development)
  const createTemplateDirect = useMutation({
    mutationFn: async (templateData: CreateTemplateData) => {
      const response = await apiRequest('POST', '/direct-sql-api/direct-templates', templateData);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create template');
      }
      return data.template;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      toast({
        title: 'Success',
        description: 'Template created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create template',
        variant: 'destructive',
      });
    }
  });

  const updateTemplateDirect = useMutation({
    mutationFn: async (templateData: UpdateTemplateData) => {
      const response = await apiRequest('PATCH', `/direct-sql-api/direct-templates/${templateData.id}`, templateData);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update template');
      }
      return data.template;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      toast({
        title: 'Success',
        description: 'Template updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update template',
        variant: 'destructive',
      });
    }
  });

  const deleteTemplateDirect = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest('DELETE', `/direct-sql-api/direct-templates/${id}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete template');
      }
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/paper-templates'] });
      toast({
        title: 'Success',
        description: 'Template deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete template',
        variant: 'destructive',
      });
    }
  });

  return {
    templates,
    isLoadingTemplates,
    isCreatingTemplate,
    isUpdatingTemplate,
    isDeletingTemplate,
    refetchTemplates,
    getTemplate,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createTemplateDirect,
    updateTemplateDirect,
    deleteTemplateDirect
  };
}