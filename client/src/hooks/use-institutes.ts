import { useState, useCallback, useRef } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "./use-toast";
import { queryClient } from "@/lib/queryClient";

export interface Institute {
  id: number;
  name: string;
  code: string;
  logoUrl?: string;
  subdomain: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
  createdAt: string;
  updatedAt: string;
  settings?: {
    headerText?: string;
    footerText?: string;
    primaryColor?: string;
    secondaryColor?: string;
    watermarkText?: string;
    examNameTemplate?: string;
  };
}

export interface CreateInstituteData {
  name: string;
  code: string;
  logoUrl?: string;
  subdomain: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
  settings?: {
    headerText?: string;
    footerText?: string;
    primaryColor?: string;
    secondaryColor?: string;
    watermarkText?: string;
    examNameTemplate?: string;
  };
}

export function useInstitutes() {
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const { toast } = useToast();

  // Keep track of whether institutes have been loaded already
  const institutesLoadedRef = useRef(false);
  
  const getInstitutes = useCallback(async () => {
    // Return cached institutes if already loaded
    if (institutesLoadedRef.current && institutes.length > 0) {
      return institutes;
    }
    
    setIsLoading(true);
    try {
      try {
        // First try the regular API
        const response = await apiRequest("GET", "/api/institutes");
        const data = await response.json();
        setInstitutes(data.institutes);
        institutesLoadedRef.current = true;
        return data.institutes;
      } catch (error) {
        // If regular API fails, try the direct SQL API
        console.log("Regular API failed, trying direct SQL API");
        const directResponse = await fetch("/direct-sql-api/direct-institutes");
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        setInstitutes(directData.institutes);
        institutesLoadedRef.current = true;
        return directData.institutes;
      }
    } catch (error: any) {
      console.error("Both APIs failed:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch institutes",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [institutes, toast]);

  const getInstitute = useCallback(async (id: number) => {
    // Check if we already have this institute in our institutes array
    if (institutes.length > 0) {
      const cachedInstitute = institutes.find(institute => institute.id === id);
      if (cachedInstitute) {
        return cachedInstitute;
      }
    }
    
    setIsLoading(true);
    try {
      try {
        // First try the regular API
        const response = await apiRequest("GET", `/api/institutes/${id}`);
        const data = await response.json();
        return data.institute;
      } catch (error) {
        // If regular API fails, try the direct SQL API
        console.log("Regular API failed, trying direct SQL API for institute");
        const directResponse = await fetch(`/direct-sql-api/direct-institutes/${id}`);
        if (!directResponse.ok) {
          throw new Error(`HTTP error! status: ${directResponse.status}`);
        }
        const directData = await directResponse.json();
        return directData.institute;
      }
    } catch (error: any) {
      console.error("Both APIs failed for institute:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch institute",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [institutes, toast]);

  const createInstitute = async (instituteData: CreateInstituteData) => {
    setIsCreating(true);
    try {
      const response = await apiRequest("POST", "/api/institutes", instituteData);
      const data = await response.json();
      
      // Invalidate institutes query cache
      queryClient.invalidateQueries({ queryKey: ['/api/institutes'] });
      
      return data.institute;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create institute";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const updateInstitute = async (code: string, instituteData: Partial<CreateInstituteData>) => {
    setIsUpdating(true);
    try {
      const institute = institutes.find(i => i.code === code);
      if (!institute) {
        throw new Error("Institute not found");
      }
      
      const response = await apiRequest("PUT", `/api/institutes/${institute.id}`, instituteData);
      const data = await response.json();
      
      // Invalidate institute query cache
      queryClient.invalidateQueries({ queryKey: ['/api/institutes'] });
      queryClient.invalidateQueries({ queryKey: [`/api/institutes/${institute.id}`] });
      
      return data.institute;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to update institute";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  return {
    institutes,
    isLoading,
    isCreating,
    isUpdating,
    getInstitutes,
    getInstitute,
    createInstitute,
    updateInstitute,
  };
}
