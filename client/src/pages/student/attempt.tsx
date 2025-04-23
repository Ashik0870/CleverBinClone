import { useAuth } from "@/hooks/use-auth";
import { useStudent, SubmitResponseData } from "@/hooks/use-student";
import { useParams, useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Loader2, Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger 
} from "@/components/ui/dialog";

export default function StudentAttempt() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const attemptId = parseInt(id);
  const [, navigate] = useLocation();
  
  const [activeQuestion, setActiveQuestion] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [responses, setResponses] = useState<Record<number, string>>({});
  
  const {
    getAttempt,
    submitResponseMutation,
    submitAttemptMutation
  } = useStudent();
  
  // Get attempt data
  const {
    data: attemptData,
    isLoading: isAttemptLoading,
    error: attemptError,
    refetch: refetchAttempt
  } = getAttempt(attemptId);
  
  // Get paper data
  const paperId = attemptData?.attempt.paperId;
  const {
    data: paperData,
    isLoading: isPaperLoading,
    error: paperError
  } = useStudent().getPaper(paperId || 0);
  
  // Effect for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      refetchAttempt();
    }, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, [refetchAttempt]);
  
  // Initialize responses from saved data
  useEffect(() => {
    if (attemptData?.responses) {
      const savedResponses: Record<number, string> = {};
      attemptData.responses.forEach(response => {
        if (response.response) {
          savedResponses[response.questionId] = response.response;
        }
      });
      setResponses(savedResponses);
    }
  }, [attemptData?.responses]);
  
  // Set initial active section and question
  useEffect(() => {
    if (paperData && !activeSection) {
      const sections = Object.keys(paperData.sections);
      if (sections.length > 0) {
        setActiveSection(sections[0]);
        const firstSectionQuestions = paperData.sections[sections[0]];
        if (firstSectionQuestions && firstSectionQuestions.length > 0) {
          setActiveQuestion(firstSectionQuestions[0].id);
        }
      }
    }
  }, [paperData, activeSection]);
  
  // Calculate time remaining
  const timeRemaining = useMemo(() => {
    if (!attemptData?.attempt || !paperData?.paper) return null;
    
    const startTime = new Date(attemptData.attempt.startTime);
    const durationMs = paperData.paper.duration * 60 * 1000;
    const endTime = new Date(startTime.getTime() + durationMs);
    const remainingMs = endTime.getTime() - currentTime.getTime();
    
    return Math.max(0, remainingMs);
  }, [attemptData?.attempt, paperData?.paper, currentTime]);
  
  // Format time remaining
  const formatTimeRemaining = useCallback(() => {
    if (!timeRemaining) return '00:00:00';
    
    const hours = Math.floor(timeRemaining / (60 * 60 * 1000));
    const minutes = Math.floor((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((timeRemaining % (60 * 1000)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, [timeRemaining]);
  
  // Auto-save response when changed
  const handleResponseChange = useCallback(async (questionId: number, value: string) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
    
    // Save to backend
    const responseData: SubmitResponseData = {
      attemptId,
      questionId,
      response: value
    };
    
    try {
      await submitResponseMutation.mutateAsync(responseData);
    } catch (error) {
      console.error("Error saving response:", error);
    }
  }, [attemptId, submitResponseMutation]);
  
  // Handle final submission
  const handleSubmitAttempt = useCallback(async () => {
    try {
      await submitAttemptMutation.mutateAsync(attemptId);
      navigate(`/student/results/${attemptId}`);
    } catch (error) {
      console.error("Error submitting attempt:", error);
    }
  }, [attemptId, submitAttemptMutation, navigate]);
  
  // Redirect if not a student
  useEffect(() => {
    if (user && user.role !== "STUDENT") {
      navigate("/");
    }
  }, [user, navigate]);
  
  // Handle loading state
  if (isAttemptLoading || isPaperLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Handle error state
  if (attemptError || paperError || !attemptData || !paperData) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle className="text-red-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Error Loading Quiz
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>There was an error loading this quiz/exam. Please try again or contact support.</p>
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
  
  // Organize questions by section for display
  const sectionQuestions = paperData.sections;
  
  // Add debug logging to see the structure
  console.log("Paper Data:", paperData);
  console.log("Sections:", sectionQuestions);
  
  // Find the current question from all questions
  const currentQuestion = activeQuestion ? 
    Object.values(sectionQuestions)
      .flat()
      .find(q => q.id === activeQuestion) : null;
      
  // Debug the current question structure to see where the content is stored
  console.log("Current Question:", currentQuestion);
  
  // Calculate progress
  const totalQuestions = Object.values(sectionQuestions).reduce((acc, questions) => acc + questions.length, 0);
  const answeredQuestions = Object.keys(responses).length;
  const progressPercent = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;
  
  // Time warning - less than 5 minutes
  const timeWarning = timeRemaining && timeRemaining < 5 * 60 * 1000;
  
  return (
    <DashboardLayout>
      <div className="h-screen flex flex-col">
        {/* Quiz Header */}
        <div className="bg-white border-b shadow-sm p-4">
          <div className="flex justify-between items-center max-w-7xl mx-auto">
            <div>
              <h1 className="text-xl font-bold">{paperData.paper.title}</h1>
              <p className="text-muted-foreground text-sm">
                {totalQuestions} questions • {paperData.paper.totalMarks} marks
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className={`flex items-center border rounded-md px-3 py-1.5 
                ${timeWarning ? 'border-red-300 bg-red-50 text-red-600' : 'border-muted-foreground/20'}`}>
                <Clock className={`h-4 w-4 mr-1.5 ${timeWarning ? 'text-red-500' : 'text-muted-foreground'}`} />
                <span className={`font-mono ${timeWarning ? 'font-bold' : ''}`}>
                  {formatTimeRemaining()}
                </span>
              </div>
              
              <Button
                onClick={() => setConfirmSubmitOpen(true)}
                disabled={submitAttemptMutation.isPending}
              >
                {submitAttemptMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Finish Quiz"
                )}
              </Button>
            </div>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="border-b">
          <div className="flex justify-between text-xs text-muted-foreground px-4 py-1 max-w-7xl mx-auto">
            <span>
              Progress: {answeredQuestions}/{totalQuestions} questions answered
            </span>
            <span>
              {progressPercent.toFixed(0)}% complete
            </span>
          </div>
          <Progress value={progressPercent} className="h-1 rounded-none" />
        </div>
        
        {/* Quiz Content */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto p-4 flex gap-4 h-full">
            {/* Questions Navigator */}
            <div className="w-64 shrink-0 hidden md:block">
              <div className="border rounded-md overflow-hidden">
                <Tabs defaultValue={activeSection || undefined} onValueChange={(val) => setActiveSection(val)}>
                  <TabsList className="flex bg-muted">
                    {Object.keys(sectionQuestions).map((sectionId) => (
                      <TabsTrigger
                        key={sectionId}
                        value={sectionId}
                        className="flex-1"
                      >
                        Section {sectionId}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  
                  {Object.entries(sectionQuestions).map(([sectionId, questions]) => (
                    <TabsContent key={sectionId} value={sectionId} className="p-0 m-0">
                      <div className="grid grid-cols-4 gap-2 p-3">
                        {questions.map((question, index) => (
                          <Button
                            key={question.id}
                            variant={activeQuestion === question.id ? "default" : 
                              responses[question.id] ? "outline" : "ghost"}
                            className={`h-10 w-10 p-0 font-medium
                              ${responses[question.id] ? "border-green-500 border-2" : ""}
                            `}
                            onClick={() => {
                              setActiveQuestion(question.id);
                              setActiveSection(sectionId);
                            }}
                          >
                            {question.questionNumber || index + 1}
                          </Button>
                        ))}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </div>
              
              <div className="mt-4 text-sm text-muted-foreground space-y-2">
                <div className="flex items-center">
                  <div className="h-4 w-4 rounded-sm border-2 border-green-500 mr-2"></div>
                  <span>Answered</span>
                </div>
                <div className="flex items-center">
                  <div className="h-4 w-4 rounded-sm bg-primary mr-2"></div>
                  <span>Current question</span>
                </div>
                <div className="flex items-center">
                  <div className="h-4 w-4 rounded-sm border mr-2"></div>
                  <span>Unanswered</span>
                </div>
              </div>
            </div>
            
            {/* Current Question */}
            <div className="flex-1">
              <Card className="h-full">
                {currentQuestion ? (
                  <>
                    <CardHeader className="border-b">
                      <div className="flex justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            Question {currentQuestion.questionNumber || getAllQuestionsFlattened().findIndex(q => q.id === currentQuestion.id) + 1}
                            <span className="text-sm bg-muted px-2 py-0.5 rounded-full">
                              {currentQuestion.marks} mark{currentQuestion.marks > 1 ? 's' : ''}
                            </span>
                            <span className="text-sm bg-muted px-2 py-0.5 rounded-full capitalize">
                              {currentQuestion.difficulty.toLowerCase()}
                            </span>
                          </CardTitle>
                          <CardDescription>
                            Type: {currentQuestion.type.replace(/_/g, ' ')}
                          </CardDescription>
                        </div>
                        
                        <div className="text-right">
                          <span className={`px-2 py-1 rounded-full text-xs
                            ${responses[currentQuestion.id] ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}
                          `}>
                            {responses[currentQuestion.id] ? (
                              <span className="flex items-center">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Answered
                              </span>
                            ) : (
                              <span className="flex items-center">
                                <XCircle className="h-3 w-3 mr-1" />
                                Not answered
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="p-6">
                      <div className="mb-6">
                        <div className="text-lg font-medium mb-4 whitespace-pre-line">
                          {/* Try all possible locations where question text might be found */}
                          {currentQuestion.content || 
                           currentQuestion.text || 
                           (currentQuestion.question && typeof currentQuestion.question === 'string' 
                             ? currentQuestion.question 
                             : currentQuestion.question_text ||
                               (currentQuestion.questionData && currentQuestion.questionData.content) ||
                               (currentQuestion.questionData && currentQuestion.questionData.text) ||
                               (currentQuestion.data && currentQuestion.data.content) ||
                               (currentQuestion.data && currentQuestion.data.text) ||
                               "Question text not available")}
                          
                          {/* Debug information during development */}
                          {process.env.NODE_ENV !== 'production' && (
                            <div className="mt-2 text-xs text-muted-foreground">
                              <details>
                                <summary className="cursor-pointer">Debug info</summary>
                                <pre className="p-2 bg-muted rounded text-wrap mt-1">
                                  {JSON.stringify({
                                    id: currentQuestion.id,
                                    type: currentQuestion.type,
                                    content: currentQuestion.content,
                                    text: currentQuestion.text,
                                    question: currentQuestion.question,
                                    allKeys: Object.keys(currentQuestion)
                                  }, null, 2)}
                                </pre>
                              </details>
                            </div>
                          )}
                        </div>
                        
                        <Separator className="my-6" />
                        
                        {/* Question type specific inputs */}
                        {currentQuestion.type === "MCQ_SINGLE" && currentQuestion.options && (
                          <RadioGroup
                            value={responses[currentQuestion.id] || ""}
                            onValueChange={(value) => handleResponseChange(currentQuestion.id, value)}
                            className="space-y-3"
                          >
                            {/* Check if options has a choices array, which is what we're seeing in the logs */}
                            {currentQuestion.options.choices && Array.isArray(currentQuestion.options.choices) ? (
                              // Render choices array format
                              currentQuestion.options.choices.map((choice) => (
                                <div key={choice.id} className="flex items-start space-x-2 border p-3 rounded-md hover:bg-muted/50">
                                  <RadioGroupItem id={`option-${choice.id}`} value={choice.id} />
                                  <Label htmlFor={`option-${choice.id}`} className="font-normal cursor-pointer flex-1">
                                    {choice.text}
                                  </Label>
                                </div>
                              ))
                            ) : (
                              // Fallback to original format as a backup
                              Object.entries(currentQuestion.options).map(([key, value]) => {
                                // For debugging
                                console.log("Option key:", key, "Option value:", value);
                                
                                // Skip non-option properties
                                if (key === 'correctAnswers' || key === 'solution') {
                                  return null;
                                }
                                
                                // Handle different value formats
                                const optionText = typeof value === 'string' ? value : 
                                  value && typeof value === 'object' && 'text' in value ? value.text : 
                                  JSON.stringify(value);
                                
                                return (
                                  <div key={key} className="flex items-start space-x-2 border p-3 rounded-md hover:bg-muted/50">
                                    <RadioGroupItem id={`option-${key}`} value={key} />
                                    <Label htmlFor={`option-${key}`} className="font-normal cursor-pointer flex-1">
                                      {optionText}
                                    </Label>
                                  </div>
                                );
                              }).filter(Boolean)
                            )}
                          </RadioGroup>
                        )}
                        
                        {currentQuestion.type === "TRUE_FALSE" && (
                          <RadioGroup
                            value={responses[currentQuestion.id] || ""}
                            onValueChange={(value) => handleResponseChange(currentQuestion.id, value)}
                            className="space-y-3"
                          >
                            <div className="flex items-start space-x-2 border p-3 rounded-md hover:bg-muted/50">
                              <RadioGroupItem id="option-true" value="TRUE" />
                              <Label htmlFor="option-true" className="font-normal cursor-pointer">
                                True
                              </Label>
                            </div>
                            <div className="flex items-start space-x-2 border p-3 rounded-md hover:bg-muted/50">
                              <RadioGroupItem id="option-false" value="FALSE" />
                              <Label htmlFor="option-false" className="font-normal cursor-pointer">
                                False
                              </Label>
                            </div>
                          </RadioGroup>
                        )}
                        
                        {currentQuestion.type === "FILL_IN_BLANK" && (
                          <div className="space-y-2">
                            <Label htmlFor="blank-answer">Your Answer</Label>
                            <Input
                              id="blank-answer"
                              value={responses[currentQuestion.id] || ""}
                              onChange={(e) => handleResponseChange(currentQuestion.id, e.target.value)}
                              placeholder="Type your answer here..."
                              className="max-w-md"
                            />
                          </div>
                        )}
                        
                        {currentQuestion.type === "SHORT_ANSWER" && (
                          <div className="space-y-2">
                            <Label htmlFor="short-answer">Your Answer</Label>
                            <Textarea
                              id="short-answer"
                              value={responses[currentQuestion.id] || ""}
                              onChange={(e) => handleResponseChange(currentQuestion.id, e.target.value)}
                              placeholder="Type your answer here..."
                              className="min-h-[150px]"
                            />
                          </div>
                        )}
                      </div>
                    </CardContent>
                    
                    <CardFooter className="border-t px-6 py-4 flex justify-between">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          disabled={!getPreviousQuestion()}
                          onClick={() => {
                            const prev = getPreviousQuestion();
                            if (prev) {
                              setActiveQuestion(prev.id);
                              setActiveSection(prev.sectionId);
                            }
                          }}
                        >
                          Previous
                        </Button>
                        
                        <Button
                          variant="outline"
                          disabled={!getNextQuestion()}
                          onClick={() => {
                            const next = getNextQuestion();
                            if (next) {
                              setActiveQuestion(next.id);
                              setActiveSection(next.sectionId);
                            }
                          }}
                        >
                          Next
                        </Button>
                      </div>
                      
                      <Button
                        onClick={() => setConfirmSubmitOpen(true)}
                        disabled={submitAttemptMutation.isPending}
                      >
                        Finish Quiz
                      </Button>
                    </CardFooter>
                  </>
                ) : (
                  <CardContent className="flex flex-col items-center justify-center h-full">
                    <div className="text-center">
                      <p className="text-muted-foreground mb-4">No question selected.</p>
                      <Button onClick={() => {
                        const firstSection = Object.keys(sectionQuestions)[0];
                        if (firstSection) {
                          const firstQuestion = sectionQuestions[firstSection][0];
                          if (firstQuestion) {
                            setActiveSection(firstSection);
                            setActiveQuestion(firstQuestion.id);
                          }
                        }
                      }}>
                        Go to First Question
                      </Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            </div>
          </div>
        </div>
      </div>
      
      {/* Submit Confirmation Dialog */}
      <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Quiz</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit your quiz? You will not be able to make any changes after submission.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <div className="flex items-center justify-between mb-2">
              <span>Questions answered:</span>
              <span className="font-medium">{answeredQuestions} of {totalQuestions}</span>
            </div>
            
            <Progress value={progressPercent} className="h-2" />
            
            {answeredQuestions < totalQuestions && (
              <div className="mt-4 p-3 bg-amber-50 text-amber-800 rounded-md">
                <p className="text-sm flex items-start">
                  <AlertTriangle className="h-4 w-4 mr-1.5 mt-0.5 shrink-0" />
                  <span>
                    You have {totalQuestions - answeredQuestions} unanswered questions. 
                    Are you sure you want to submit?
                  </span>
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmSubmitOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitAttempt}
              disabled={submitAttemptMutation.isPending}
            >
              {submitAttemptMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Quiz"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
  
  // Helper functions for navigation
  function getPreviousQuestion() {
    if (!currentQuestion) return null;
    
    const allQuestions = getAllQuestionsFlattened();
    const currentIndex = allQuestions.findIndex(q => q.id === currentQuestion.id);
    
    if (currentIndex > 0) {
      return allQuestions[currentIndex - 1];
    }
    
    return null;
  }
  
  function getNextQuestion() {
    if (!currentQuestion) return null;
    
    const allQuestions = getAllQuestionsFlattened();
    const currentIndex = allQuestions.findIndex(q => q.id === currentQuestion.id);
    
    if (currentIndex < allQuestions.length - 1) {
      return allQuestions[currentIndex + 1];
    }
    
    return null;
  }
  
  function getAllQuestionsFlattened() {
    return Object.entries(sectionQuestions).flatMap(([sectionId, questions]) => 
      questions.map(q => ({ ...q, sectionId }))
    ).sort((a, b) => {
      // First sort by section name alphabetically
      if (a.sectionName !== b.sectionName) {
        return (a.sectionName || '').localeCompare(b.sectionName || '');
      }
      // Then by question number
      return (a.questionNumber || 0) - (b.questionNumber || 0);
    }
    );
  }
}