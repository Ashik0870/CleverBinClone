import { apiRequest } from "./queryClient";
import { USER_ROLES } from "./constants";

export interface User {
  id: number;
  name: string;
  email: string;
  username: string;
  role: "FACULTY" | "INSTITUTE_ADMIN" | "REVIEWER" | "SUPER_ADMIN" | "STUDENT";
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
  role: "FACULTY" | "INSTITUTE_ADMIN" | "REVIEWER" | "SUPER_ADMIN" | "STUDENT";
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
    const response = await apiRequest("GET", "/api/auth/user");
    const data = await response.json();
    return data.user;
  } catch (error) {
    return null;
  }
}

export function hasPermission(user: User | null, requiredRoles: Array<"SUPER_ADMIN" | "INSTITUTE_ADMIN" | "FACULTY" | "REVIEWER" | "STUDENT">): boolean {
  if (!user) return false;
  return requiredRoles.includes(user.role);
}
