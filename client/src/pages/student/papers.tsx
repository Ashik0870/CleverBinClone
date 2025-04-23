import { useAuth } from "@/hooks/use-auth";
import { useStudent } from "@/hooks/use-student";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, Clock, FileText, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function StudentPapers() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  
  const {
    availablePapers,
    isPapersLoading,
    papersError,
    startAttemptMutation
  } = useStudent();
  
  // Redirect if not a student
  useEffect(() => {
    if (user && user.role !== "STUDENT") {
      navigate("/");
    }
  }, [user, navigate]);
  
  // Handle starting a new attempt
  const handleStartAttempt = async (paperId: number) => {
    try {
      const result = await startAttemptMutation.mutateAsync(paperId);
      navigate(`/student/attempt/${result.attemptId}`);
    } catch (error) {
      console.error("Failed to start attempt", error);
    }
  };
  
  // Handle loading state
  if (isPapersLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Handle error state
  if (papersError) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle className="text-red-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Error Loading Papers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>There was an error loading the available papers. Please try again later.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" onClick={() => navigate("/student/dashboard")}>
                Back to Dashboard
              </Button>
            </CardFooter>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <div className="px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Available Quizzes</h1>
        
        {Array.isArray(availablePapers) && availablePapers.length === 0 ? (
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle>No Quizzes Available</CardTitle>
            </CardHeader>
            <CardContent>
              <p>There are currently no quizzes available for you to take.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Please check back later or contact your instructor.
              </p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" onClick={() => navigate("/student/dashboard")}>
                Back to Dashboard
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.isArray(availablePapers) && availablePapers.map((paper) => (
              <Card key={paper.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-xl">{paper.title}</CardTitle>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="outline" className="flex items-center">
                      <Calendar className="h-3.5 w-3.5 mr-1.5" />
                      {paper.subject?.name || 'No Subject'}
                    </Badge>
                    <Badge variant="outline" className="flex items-center">
                      <Clock className="h-3.5 w-3.5 mr-1.5" />
                      {paper.duration} mins
                    </Badge>
                    <Badge variant="outline" className="flex items-center">
                      <FileText className="h-3.5 w-3.5 mr-1.5" />
                      {paper.totalMarks} marks
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {paper.description || "No description provided"}
                  </p>
                  {paper.startDate && paper.endDate && (
                    <div className="mt-4 text-xs text-muted-foreground">
                      <div className="mb-1">
                        <span className="font-medium">Available from:</span> {format(new Date(paper.startDate), 'MMM dd, yyyy')}
                      </div>
                      <div>
                        <span className="font-medium">Due by:</span> {format(new Date(paper.endDate), 'MMM dd, yyyy')}
                      </div>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="border-t pt-4 mt-auto">
                  <div className="w-full flex justify-between">
                    <Button 
                      variant="outline"
                      onClick={() => navigate(`/student/paper/${paper.id}`)}
                    >
                      View Details
                    </Button>
                    <Button
                      onClick={() => handleStartAttempt(paper.id)}
                      disabled={startAttemptMutation.isPending}
                    >
                      Start Quiz
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}