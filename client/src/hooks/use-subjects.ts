import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Subject } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const getSubjects = async (instituteId: number) => {
    setIsLoading(true);
    try {
      try {
        // First try regular API
        const response = await apiRequest(`/api/subjects?instituteId=${instituteId}`);
        const data = await response.json();
        setSubjects(data.subjects || []);
        return data.subjects;
      } catch (error) {
        // If regular API fails, try direct SQL API
        console.log("Regular API failed, trying direct SQL API for subjects");
        const directResponse = await fetch(`/direct-sql-api/direct-subjects?instituteId=${instituteId}`);
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        setSubjects(directData.subjects || []);
        return directData.subjects;
      }
    } catch (error: any) {
      console.error('Both APIs failed for subjects:', error);
      toast({
        title: 'Error',
        description: 'Failed to load subjects',
        variant: 'destructive',
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const getSubject = async (id: number) => {
    setIsLoading(true);
    try {
      try {
        // First try regular API
        const response = await apiRequest(`/api/subjects/${id}`);
        const data = await response.json();
        return data.subject;
      } catch (error) {
        // If regular API fails, try direct SQL API
        console.log("Regular API failed, trying direct SQL API for subject", id);
        const directResponse = await fetch(`/direct-sql-api/direct-subjects/${id}`);
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        return directData.subject;
      }
    } catch (error: any) {
      console.error('Both APIs failed for subject:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch subject',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    subjects,
    isLoading,
    getSubjects,
    getSubject
  };
}