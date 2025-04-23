import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { usePapers } from "@/hooks/use-papers";
import { ChevronLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PaperGeneratorForm } from "@/components/custom/paper-generator-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function PaperGeneratorCreate() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const handleSuccess = () => {
    // Navigate to the papers list
    setLocation("/paper-generator");
  };

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="mb-6">
            <Link href="/paper-generator">
              <span className="flex items-center text-primary-600 hover:text-primary-700 cursor-pointer">
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back to Question Papers
              </span>
            </Link>
          </div>
          
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">Generate New Question Paper</h1>
          </div>

          <div className="mt-6">
            {!user?.instituteId && user?.role !== 'SUPER_ADMIN' ? (
              <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                  You must be associated with an institute to create question papers.
                </AlertDescription>
              </Alert>
            ) : (
              <PaperGeneratorForm
                instituteId={user?.instituteId}
                isSuperAdmin={user?.role === 'SUPER_ADMIN'}
                onSuccess={handleSuccess}
              />
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
