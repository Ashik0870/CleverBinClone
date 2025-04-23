import React, { createContext, useContext, ReactNode } from "react";
import { useToast } from "./use-toast";
import { getCurrentUser, loginUser, logoutUser, registerUser, User, RegisterData } from "@/lib/auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

// Create the context with an undefined default value
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // User query with error handling
  const { 
    data: user, 
    isLoading,
    error 
  } = useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: async () => {
      try {
        return await getCurrentUser();
      } catch (error) {
        console.error("Error loading user:", error);
        return null;
      }
    },
    staleTime: 300000, // 5 minutes
    refetchOnWindowFocus: true,
    retry: false,
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      return await loginUser(username, password);
    },
    onSuccess: (loggedInUser) => {
      queryClient.setQueryData(['/api/auth/user'], loggedInUser);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${loggedInUser.name}!`,
      });
      
      // Redirect based on user role
      if (loggedInUser.role === 'STUDENT') {
        setLocation("/student/dashboard");
      } else {
        setLocation("/");
      }
    },
    onError: (error: any) => {
      console.error("Login error:", error);
      toast({
        title: "Login Failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    }
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      return await registerUser(data);
    },
    onSuccess: () => {
      toast({
        title: "Registration Successful",
        description: "Your account has been created. You can now log in.",
      });
      setLocation("/auth/login");
    },
    onError: (error: any) => {
      console.error("Registration error:", error);
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    }
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await logoutUser();
    },
    onSuccess: () => {
      queryClient.setQueryData(['/api/auth/user'], null);
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      setLocation("/auth/login");
    },
    onError: (error: any) => {
      console.error("Logout error:", error);
      toast({
        title: "Logout Failed",
        description: "An error occurred during logout. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Helper functions that call the mutations
  const login = async (username: string, password: string) => {
    await loginMutation.mutateAsync({ username, password });
  };

  const register = async (data: RegisterData) => {
    await registerMutation.mutateAsync(data);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  return React.createElement(
    AuthContext.Provider,
    { value: { user, isLoading, login, register, logout } },
    children
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
