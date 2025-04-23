import { useAuth } from "@/hooks/use-auth";
import { useStudent } from "@/hooks/use-student";
import { useParams, useLocation } from "wouter";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Clock, BookOpen, Award, AlertTriangle } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";

export default function StudentPaperView() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const paperId = parseInt(id);
  const [, navigate] = useLocation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  
  const { 
    getPaper, 
    startAttemptMutation,
    studentAttempts,
  } = useStudent();
  
  // Fetch paper details
  const {
    data: paperData,
    isLoading: isPaperLoading,
    error: paperError
  } = getPaper(paperId);
  
  // Redirect if not a student
  useEffect(() => {
    if (user && user.role !== "STUDENT") {
      navigate("/");
    }
  }, [user, navigate]);
  
  // Check for existing attempts
  const completedAttempt = studentAttempts.find(a => 
    a.paperId === paperId && a.status === "COMPLETED"
  );
  
  const inProgressAttempt = studentAttempts.find(a => 
    a.paperId === paperId && (a.status === "STARTED" || a.status === "IN_PROGRESS")
  );
  
  // Handle starting a new attempt
  const handleStartAttempt = async () => {
    if (inProgressAttempt) {
      // Continue existing attempt
      navigate(`/student/attempt/${inProgressAttempt.id}`);
    } else {
      try {
        const result = await startAttemptMutation.mutateAsync(paperId);
        const attemptId = result.attempt.id;
        navigate(`/student/attempt/${attemptId}`);
      } catch (error) {
        console.error("Error starting attempt:", error);
      }
    }
  };
  
  if (isPaperLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </DashboardLayout>
    );
  }
  
  if (paperError || !paperData) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-3xl">
            <CardHeader>
              <CardTitle className="text-red-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Error Loading Paper
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>There was an error loading this quiz/exam. Please try again later or contact support.</p>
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
  
  const { paper, sections = {} } = paperData || {};
  
  // Count total questions with a default value of 0
  const totalQuestions = sections && Object.values(sections).length > 0 ? 
    Object.values(sections).reduce((acc, sectionQuestions: any) => 
      acc + (sectionQuestions && Array.isArray(sectionQuestions) ? sectionQuestions.length : 0), 0
    ) : 0;
  
  // Debug paper data - this helps diagnose issues with paper status
  console.log("Paper data:", paper);
  
  // Show papers with status PUBLISHED or APPROVED (the actual status in our database)
  // Hide papers with status DRAFT or PENDING_REVIEW
  if (paper && paper.status && paper.status !== "PUBLISHED" && paper.status !== "APPROVED") {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-3xl">
            <CardHeader>
              <CardTitle className="text-amber-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Paper Not Available
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>This quiz/exam is not yet available for students. Please check back later.</p>
              <p className="text-sm text-muted-foreground mt-2">Paper status: {paper.status}</p>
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
        <Card className="mx-auto max-w-3xl">
          <CardHeader>
            <CardTitle>{paper.title}</CardTitle>
            <CardDescription>
              This is a {paper.type === "QUIZ" ? "quiz" : "exam"} with {totalQuestions} questions
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="flex items-center border rounded-lg p-3">
                <Clock className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Duration</p>
                  <p className="text-xl">{paper.duration} minutes</p>
                </div>
              </div>
              
              <div className="flex items-center border rounded-lg p-3">
                <Award className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Total Marks</p>
                  <p className="text-xl">{paper.totalMarks}</p>
                </div>
              </div>
              
              <div className="flex items-center border rounded-lg p-3">
                <BookOpen className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Total Questions</p>
                  <p className="text-xl">{totalQuestions}</p>
                </div>
              </div>
            </div>
            
            {paper.settings?.instructions && (
              <div className="mb-6">
                <h3 className="text-lg font-medium mb-2">Instructions</h3>
                <div className="bg-muted p-4 rounded-md">
                  <p className="whitespace-pre-line">{paper.settings.instructions}</p>
                </div>
              </div>
            )}
            
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-2">Sections</h3>
              {sections && Object.entries(sections).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(sections).map(([sectionId, questions]: [string, any]) => (
                    <div key={sectionId} className="border rounded-md p-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">Section {sectionId}</h4>
                        <span className="text-sm text-muted-foreground">
                          {questions && Array.isArray(questions) ? questions.length : 0} questions
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No sections defined</p>
              )}
            </div>
            
            {completedAttempt && (
              <div className="bg-green-50 border-green-200 border rounded-md p-4 mb-6">
                <h3 className="text-lg font-medium text-green-700 mb-2">Previously Completed</h3>
                <p className="text-green-600 mb-2">
                  You have already completed this quiz. You scored {completedAttempt.totalScore} out of {completedAttempt.maxScore} ({((completedAttempt.totalScore || 0) / completedAttempt.maxScore * 100).toFixed(1)}%).
                </p>
                <Button 
                  variant="outline" 
                  className="bg-green-100 hover:bg-green-200 border-green-300 text-green-700"
                  onClick={() => navigate(`/student/results/${completedAttempt.id}`)}
                >
                  View Your Results
                </Button>
              </div>
            )}
            
            {inProgressAttempt && (
              <div className="bg-amber-50 border-amber-200 border rounded-md p-4 mb-6">
                <h3 className="text-lg font-medium text-amber-700 mb-2">In Progress</h3>
                <p className="text-amber-600 mb-2">
                  You have already started this quiz but haven't finished it yet.
                </p>
                <Button 
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                  onClick={() => navigate(`/student/attempt/${inProgressAttempt.id}`)}
                >
                  Continue Attempt
                </Button>
              </div>
            )}
          </CardContent>
          
          <CardFooter className="flex justify-between border-t pt-6">
            <Button variant="outline" onClick={() => navigate("/student/dashboard")}>
              Back to Dashboard
            </Button>
            
            {!completedAttempt && !inProgressAttempt && (
              <Button onClick={() => setConfirmOpen(true)}>
                Start Quiz
              </Button>
            )}
            
            {inProgressAttempt && (
              <Button onClick={() => navigate(`/student/attempt/${inProgressAttempt.id}`)}>
                Continue Attempt
              </Button>
            )}
          </CardFooter>
        </Card>
        
        {/* Confirmation Dialog */}
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start Quiz</DialogTitle>
              <DialogDescription>
                You are about to start the quiz. Are you ready to begin?
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4">
              <div className="flex items-center justify-between py-1">
                <span className="font-medium">Duration:</span>
                <span>{paper.duration} minutes</span>
              </div>
              <Separator className="my-2" />
              <div className="flex items-center justify-between py-1">
                <span className="font-medium">Total Questions:</span>
                <span>{totalQuestions}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex items-center justify-between py-1">
                <span className="font-medium">Total Marks:</span>
                <span>{paper.totalMarks}</span>
              </div>
              
              <div className="mt-4 p-3 bg-amber-50 text-amber-800 rounded-md">
                <p className="text-sm">
                  <AlertTriangle className="h-4 w-4 inline mr-1" />
                  Once you start, the timer will begin and cannot be paused.
                </p>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleStartAttempt} disabled={startAttemptMutation.isPending}>
                {startAttemptMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Starting...
                  </>
                ) : (
                  "Start Now"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}