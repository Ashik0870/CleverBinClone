import { useState, useCallback, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Subject } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Keep a cache of subjects per institute ID
  const subjectsCache = useRef<Record<number, Subject[]>>({});
  
  const getSubjects = useCallback(async (instituteId: number) => {
    // Return cached subjects if available
    if (subjectsCache.current[instituteId]) {
      setSubjects(subjectsCache.current[instituteId]);
      return subjectsCache.current[instituteId];
    }
    
    setIsLoading(true);
    try {
      try {
        // First try regular API
        const response = await apiRequest(`/api/subjects?instituteId=${instituteId}`);
        const data = await response.json();
        const subjectsData = data.subjects || [];
        setSubjects(subjectsData);
        // Cache the results
        subjectsCache.current[instituteId] = subjectsData;
        return subjectsData;
      } catch (error) {
        // If regular API fails, try direct SQL API
        console.log("Regular API failed, trying direct SQL API for subjects");
        const directResponse = await fetch(`/direct-sql-api/direct-subjects?instituteId=${instituteId}`);
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        const subjectsData = directData.subjects || [];
        setSubjects(subjectsData);
        // Cache the results
        subjectsCache.current[instituteId] = subjectsData;
        return subjectsData;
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
  }, [toast]);

  const getSubject = useCallback(async (id: number) => {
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
  }, [toast]);

  return {
    subjects,
    isLoading,
    getSubjects,
    getSubject
  };
}