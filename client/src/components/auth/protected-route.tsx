import React, { useEffect, useState } from "react";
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
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isLoading) {
      // If not authenticated
      if (!user) {
        setLocation("/auth/login");
        return;
      }

      // If allowedRoles is specified and user's role is not included
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        // Student users should go to student dashboard
        if (user.role === "STUDENT") {
          setLocation("/student/dashboard");
          return;
        }
        
        // Non-student unauthorized users go to main dashboard
        setLocation("/");
        return;
      }

      // User is authorized
      setAuthorized(true);
    }
  }, [user, isLoading, allowedRoles, setLocation]);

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

        if (authorized === true) {
          return <Component />;
        }

        // Show loading while authorization check is happening or redirecting
        return (
          <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        );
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