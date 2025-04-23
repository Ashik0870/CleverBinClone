import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useToast } from "./use-toast";
import { getCurrentUser, loginUser, logoutUser, registerUser, User, RegisterData } from "@/lib/auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";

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
  const [user, setUser] = useState<User | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Use React Query for fetching the current user
  const { 
    data: currentUser, 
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
  
  // Update user state when currentUser changes
  useEffect(() => {
    if (currentUser !== undefined) {
      setUser(currentUser);
    }
  }, [currentUser]);

  const login = async (username: string, password: string) => {
    try {
      const loggedInUser = await loginUser(username, password);
      setUser(loggedInUser);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${loggedInUser.name}!`,
      });
      setLocation("/");
    } catch (error: any) {
      console.error("Login error:", error);
      throw new Error(error.message || "Login failed");
    }
  };

  const register = async (data: RegisterData) => {
    try {
      await registerUser(data);
      toast({
        title: "Registration Successful",
        description: "Your account has been created. You can now log in.",
      });
      setLocation("/auth/login");
    } catch (error: any) {
      console.error("Registration error:", error);
      throw new Error(error.message || "Registration failed");
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      setUser(null);
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      setLocation("/auth/login");
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Logout Failed",
        description: "An error occurred during logout. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Using a different JSX format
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
