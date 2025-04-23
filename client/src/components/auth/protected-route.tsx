import React from "react";
import { Route, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

type ProtectedRouteProps = {
  component: React.ComponentType;
  path: string;
  allowedRoles?: string[];
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  component: Component,
  path,
  allowedRoles = [],
}) => {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <Route
      path={path}
      component={() => {
        if (isLoading) {
          return (
            <div className="flex items-center justify-center min-h-screen">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          );
        }

        // If not authenticated, redirect to login
        if (!user) {
          setLocation("/auth/login");
          return null;
        }

        // If allowedRoles is specified and user's role is not included, redirect
        if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
          // Student users should go to student dashboard
          if (user.role === "STUDENT") {
            setLocation("/student/dashboard");
            return null;
          }
          
          // Non-student unauthorized users go to main dashboard
          setLocation("/");
          return null;
        }

        // If user is authorized, render the component
        return <Component />;
      }}
    />
  );
};

// Special protected route for student-only pages
export const StudentRoute: React.FC<Omit<ProtectedRouteProps, "allowedRoles">> = ({
  component,
  path,
}) => {
  return (
    <ProtectedRoute
      component={component}
      path={path}
      allowedRoles={["STUDENT"]}
    />
  );
};

// Special protected route for admin-only pages
export const AdminRoute: React.FC<Omit<ProtectedRouteProps, "allowedRoles">> = ({
  component,
  path,
}) => {
  return (
    <ProtectedRoute
      component={component}
      path={path}
      allowedRoles={["SUPER_ADMIN", "INSTITUTE_ADMIN"]}
    />
  );
};

// Special protected route for faculty-only pages
export const FacultyRoute: React.FC<Omit<ProtectedRouteProps, "allowedRoles">> = ({
  component,
  path,
}) => {
  return (
    <ProtectedRoute
      component={component}
      path={path}
      allowedRoles={["SUPER_ADMIN", "INSTITUTE_ADMIN", "FACULTY"]}
    />
  );
};