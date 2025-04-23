import { apiRequest } from "./queryClient";
import { USER_ROLES } from "./constants";

export interface User {
  id: number;
  name: string;
  email: string;
  username: string;
  role: typeof USER_ROLES[keyof typeof USER_ROLES];
  instituteId?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface LoginResponse {
  message: string;
  user: User;
}

export interface RegisterData {
  name: string;
  email: string;
  username: string;
  password: string;
  instituteId?: number;
  role: typeof USER_ROLES[keyof typeof USER_ROLES];
}

export interface RegisterResponse {
  message: string;
  user: User;
}

export async function loginUser(username: string, password: string): Promise<User> {
  const response = await apiRequest("POST", "/api/auth/login", { username, password });
  const data = await response.json() as LoginResponse;
  return data.user;
}

export async function registerUser(userData: RegisterData): Promise<User> {
  const response = await apiRequest("POST", "/api/auth/register", userData);
  const data = await response.json() as RegisterResponse;
  return data.user;
}

export async function logoutUser(): Promise<void> {
  await apiRequest("GET", "/api/auth/logout");
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    console.log("Making GET request to: /api/auth/user");
    const response = await fetch("/api/auth/user", {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });
    
    if (response.status === 401) {
      console.log("User not authenticated (401 Unauthorized)");
      return null;
    }
    
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.user;
  } catch (error) {
    console.error("API request error:", error);
    return null;
  }
}

export function hasPermission(
  user: User | null, 
  requiredRoles: Array<typeof USER_ROLES[keyof typeof USER_ROLES]>
): boolean {
  if (!user) return false;
  return requiredRoles.includes(user.role);
}
