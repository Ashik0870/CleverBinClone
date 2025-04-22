import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "./use-toast";
import { queryClient } from "@/lib/queryClient";
import { DIFFICULTY_LEVELS, QUESTION_TYPES } from "@/lib/constants";
import { useAuth } from "./use-auth";

export interface Subject {
  id: number;
  instituteId: number;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: number;
  subjectId: number;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: number;
  chapterId: number;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: number;
  instituteId: number;
  subjectId: number;
  chapterId?: number;
  topicId?: number;
  createdBy: number;
  type: keyof typeof QUESTION_TYPES;
  difficulty: keyof typeof DIFFICULTY_LEVELS;
  marks: number;
  content: string;
  options: {
    choices?: { id: string; text: string; isCorrect: boolean }[];
    matchItems?: { left: string; right: string }[];
    correctAnswers?: string[];
    solution?: string;
  };
  createdAt: string;
  updatedAt: string;
  usageCount: number;
}

export interface CreateQuestionData {
  instituteId: number;
  subjectId: number;
  chapterId?: number;
  topicId?: number;
  type: keyof typeof QUESTION_TYPES;
  difficulty: keyof typeof DIFFICULTY_LEVELS;
  marks: number;
  content: string;
  options: {
    choices?: { id: string; text: string; isCorrect: boolean }[];
    matchItems?: { left: string; right: string }[];
    correctAnswers?: string[];
    solution?: string;
  };
}

export function useQuestionBank() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(false);
  const [isLoadingChapters, setIsLoadingChapters] = useState(false);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const getSubjects = async (instituteId: number) => {
    if (!instituteId) return [];
    
    setIsLoadingSubjects(true);
    try {
      // Use the provided instituteId parameter
      const response = await apiRequest("GET", `/api/subjects?instituteId=${instituteId}`);
      const data = await response.json();
      setSubjects(data.subjects);
      return data.subjects;
    } catch (error: any) {
      console.error("Error in getSubjects:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch subjects",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoadingSubjects(false);
    }
  };

  const getChapters = async (subjectId: number) => {
    setIsLoadingChapters(true);
    try {
      const response = await apiRequest("GET", `/api/chapters?subjectId=${subjectId}`);
      const data = await response.json();
      setChapters(data.chapters);
      return data.chapters;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch chapters",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoadingChapters(false);
    }
  };

  const getTopics = async (chapterId: number) => {
    setIsLoadingTopics(true);
    try {
      const response = await apiRequest("GET", `/api/topics?chapterId=${chapterId}`);
      const data = await response.json();
      setTopics(data.topics);
      return data.topics;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch topics",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoadingTopics(false);
    }
  };

  const getQuestions = async (filters: {
    instituteId?: number;
    subjectId?: number;
    chapterId?: number;
    topicId?: number;
    type?: keyof typeof QUESTION_TYPES;
    difficulty?: keyof typeof DIFFICULTY_LEVELS;
  }) => {
    // Required parameters check
    if (!filters.instituteId || !filters.subjectId) {
      setQuestions([]);
      return [];
    }
    
    setIsLoadingQuestions(true);
    try {
      let url = "/api/questions?";
      const queryParams = new URLSearchParams();
      
      if (filters.instituteId) queryParams.append("instituteId", filters.instituteId.toString());
      if (filters.subjectId) queryParams.append("subjectId", filters.subjectId.toString());
      if (filters.chapterId) queryParams.append("chapterId", filters.chapterId.toString());
      if (filters.topicId) queryParams.append("topicId", filters.topicId.toString());
      if (filters.type) queryParams.append("type", filters.type);
      if (filters.difficulty) queryParams.append("difficulty", filters.difficulty);
      
      url += queryParams.toString();
      
      const response = await apiRequest("GET", url);
      const data = await response.json();
      setQuestions(data.questions);
      return data.questions;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch questions",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const createQuestion = async (questionData: CreateQuestionData) => {
    setIsCreating(true);
    try {
      if (!user) {
        throw new Error("User not authenticated. Please log in to create questions.");
      }
      
      // Add the user's ID as the createdBy field
      const questionWithCreator = {
        ...questionData,
        createdBy: user.id,
      };
      
      console.log("Creating question with data:", questionWithCreator);
      
      const response = await apiRequest("POST", "/api/questions", questionWithCreator);
      const data = await response.json();
      
      // Invalidate questions query cache
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      
      return data.question;
    } catch (error: any) {
      console.error("Error creating question:", error);
      const errorMessage = error.message || "Failed to create question";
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

  const createSubject = async (subjectData: { 
    instituteId: number; 
    name: string; 
    code: string;
  }) => {
    try {
      const response = await apiRequest("POST", "/api/subjects", subjectData);
      const data = await response.json();
      
      // Invalidate subjects query cache
      queryClient.invalidateQueries({ queryKey: ['/api/subjects'] });
      
      return data.subject;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create subject";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const createChapter = async (chapterData: { 
    subjectId: number; 
    name: string; 
    code: string;
    description?: string;
  }) => {
    try {
      const response = await apiRequest("POST", "/api/chapters", chapterData);
      const data = await response.json();
      
      // Invalidate chapters query cache
      queryClient.invalidateQueries({ queryKey: ['/api/chapters'] });
      
      return data.chapter;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create chapter";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const updateChapter = async (
    chapterId: number,
    chapterData: { 
      subjectId: number; 
      name: string; 
      code: string;
      description?: string;
    }
  ) => {
    try {
      const response = await apiRequest("PATCH", `/api/chapters/${chapterId}`, chapterData);
      const data = await response.json();
      
      // Invalidate chapters query cache
      queryClient.invalidateQueries({ queryKey: ['/api/chapters'] });
      
      return data.chapter;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to update chapter";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const deleteChapter = async (chapterId: number) => {
    try {
      await apiRequest("DELETE", `/api/chapters/${chapterId}`);
      
      // Invalidate chapters query cache
      queryClient.invalidateQueries({ queryKey: ['/api/chapters'] });
      
      return true;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to delete chapter";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };
  
  const createTopic = async (topicData: { 
    chapterId: number; 
    name: string;
    description?: string;
  }) => {
    try {
      const response = await apiRequest("POST", "/api/topics", topicData);
      const data = await response.json();
      
      // Invalidate topics query cache
      queryClient.invalidateQueries({ queryKey: ['/api/topics'] });
      
      return data.topic;
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create topic";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const updateTopic = async (
    topicId: number,
    topicData: { 
      chapterId: number; 
      name: string;
      description?: string;
    }
  ) => {
    try {
      console.log("Attempting to update topic with ID:", topicId);
      console.log("Update topic data:", topicData);
      
      // Let's try a completely different approach - using fetch directly
      const response = await fetch(`/api/update-topic/${topicId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(topicData),
        credentials: 'include'
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error(`Failed to update topic: ${response.status} ${text}`);
        throw new Error(`Failed to update topic: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Update topic response:", data);
      
      // Invalidate topics query cache
      queryClient.invalidateQueries({ queryKey: ['/api/topics'] });
      
      return data.topic;
    } catch (error: any) {
      console.error("Error updating topic:", error);
      const errorMessage = error.message || "Failed to update topic";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const deleteTopic = async (topicId: number) => {
    try {
      console.log("Attempting to delete topic with ID:", topicId);
      
      // Let's try fetch directly here too
      const response = await fetch(`/api/delete-topic/${topicId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error(`Failed to delete topic: ${response.status} ${text}`);
        throw new Error(`Failed to delete topic: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Delete topic response:", data);
      
      // Invalidate topics query cache
      queryClient.invalidateQueries({ queryKey: ['/api/topics'] });
      
      return true;
    } catch (error: any) {
      console.error("Error deleting topic:", error);
      const errorMessage = error.message || "Failed to delete topic";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  // Update question function
  const updateQuestion = async (questionId: number, questionData: CreateQuestionData) => {
    try {
      console.log("Attempting to update question with ID:", questionId);
      
      // Using fetch directly for consistency with other operations
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(questionData),
        credentials: 'include'
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error(`Failed to update question: ${response.status} ${text}`);
        throw new Error(`Failed to update question: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Invalidate questions query cache
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      
      return data.question;
    } catch (error: any) {
      console.error("Error updating question:", error);
      const errorMessage = error.message || "Failed to update question";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };
  
  // Delete question function
  const deleteQuestion = async (questionId: number) => {
    try {
      console.log("Attempting to delete question with ID:", questionId);
      
      // Using fetch directly similar to how we handle topic deletion
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error(`Failed to delete question: ${response.status} ${text}`);
        throw new Error(`Failed to delete question: ${response.status}`);
      }
      
      // Invalidate questions query cache
      queryClient.invalidateQueries({ queryKey: ['/api/questions'] });
      
      return true;
    } catch (error: any) {
      console.error("Error deleting question:", error);
      const errorMessage = error.message || "Failed to delete question";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  return {
    subjects,
    chapters,
    topics,
    questions,
    isLoadingSubjects,
    isLoadingChapters,
    isLoadingTopics,
    isLoadingQuestions,
    isCreating,
    getSubjects,
    getChapters,
    getTopics,
    getQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    createSubject,
    createChapter,
    updateChapter,
    deleteChapter,
    createTopic,
    updateTopic,
    deleteTopic,
  };
}
