import { useAuth } from "@/hooks/use-auth";
import { useStudent } from "@/hooks/use-student";
import { useParams, useLocation } from "wouter";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle, Clock, Award, FileText, HelpCircle, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

export default function StudentResults() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const attemptId = parseInt(id);
  const [, navigate] = useLocation();
  
  const {
    getAttempt,
  } = useStudent();
  
  // Get attempt data
  const {
    data: attemptData,
    isLoading: isAttemptLoading,
    error: attemptError
  } = getAttempt(attemptId);
  
  // Get paper data
  const paperId = attemptData?.attempt.paperId;
  const {
    data: paperData,
    isLoading: isPaperLoading,
    error: paperError
  } = useStudent().getPaper(paperId || 0);
  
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
                Error Loading Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>There was an error loading your quiz results. Please try again or contact support.</p>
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
  
  // Only show results if attempt is completed
  if (attemptData.attempt.status !== "COMPLETED") {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle className="text-amber-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Results Not Available
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>This quiz has not been completed yet. You need to finish the quiz to see your results.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" onClick={() => navigate("/student/dashboard")}>
                Back to Dashboard
              </Button>
              <Button onClick={() => navigate(`/student/attempt/${attemptId}`)}>
                Continue Quiz
              </Button>
            </CardFooter>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  const { attempt, responses } = attemptData;
  const { paper, sections } = paperData;
  
  // Calculate percentage score
  const percentageScore = attempt.maxScore > 0 
    ? ((attempt.totalScore || 0) / attempt.maxScore) * 100 
    : 0;
  
  // Organize questions by section
  const sectionQuestions = sections;
  
  // Create a map of question ID to response
  const responseMap = new Map();
  responses.forEach(response => {
    responseMap.set(response.questionId, response);
  });
  
  // Create question data with responses
  const questionsWithResponses = Object.entries(sectionQuestions).flatMap(([sectionId, questions]) => 
    questions.map(question => {
      const response = responseMap.get(question.id);
      return {
        ...question,
        sectionId,
        response: response?.response || null,
        isCorrect: response?.isCorrect,
        score: response?.score || 0
      };
    })
  );
  
  // Calculate stats by question type
  const questionTypeStats = questionsWithResponses.reduce((stats, question) => {
    const type = question.type;
    if (!stats[type]) {
      stats[type] = { total: 0, correct: 0, incorrect: 0, partial: 0, score: 0, maxScore: 0 };
    }
    
    stats[type].total += 1;
    stats[type].maxScore += question.marks;
    
    if (question.isCorrect === true) {
      stats[type].correct += 1;
      stats[type].score += question.score;
    } else if (question.isCorrect === false) {
      stats[type].incorrect += 1;
    } else if (question.score > 0) {
      stats[type].partial += 1;
      stats[type].score += question.score;
    }
    
    return stats;
  }, {});
  
  // Prepare data for charts
  const pieChartData = [
    { name: 'Correct', value: questionsWithResponses.filter(q => q.isCorrect === true).length },
    { name: 'Incorrect', value: questionsWithResponses.filter(q => q.isCorrect === false).length },
    { name: 'Partially Correct', value: questionsWithResponses.filter(q => q.isCorrect !== true && q.isCorrect !== false && q.score > 0).length },
    { name: 'Unanswered', value: questionsWithResponses.filter(q => q.response === null).length }
  ].filter(item => item.value > 0);
  
  const typePerformanceData = Object.entries(questionTypeStats).map(([type, stats]) => ({
    name: type.replace(/_/g, ' '),
    score: stats.score,
    maxScore: stats.maxScore,
    percentage: stats.maxScore > 0 ? (stats.score / stats.maxScore) * 100 : 0
  }));
  
  // Define colors for charts
  const COLORS = ['#4CAF50', '#F44336', '#FF9800', '#9E9E9E'];
  
  // Get letter grade based on percentage
  const getGrade = (percent) => {
    if (percent >= 90) return { letter: 'A', color: 'text-green-600' };
    if (percent >= 80) return { letter: 'B', color: 'text-green-500' };
    if (percent >= 70) return { letter: 'C', color: 'text-yellow-500' };
    if (percent >= 60) return { letter: 'D', color: 'text-orange-500' };
    return { letter: 'F', color: 'text-red-500' };
  };
  
  const grade = getGrade(percentageScore);
  
  return (
    <DashboardLayout>
      <div className="px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Quiz Results</h1>
        
        {/* Result Summary */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>{paper.title} - Results</CardTitle>
            <CardDescription>
              Completed on {format(new Date(attempt.endTime || ''), 'MMMM dd, yyyy, h:mm a')}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-medium">Score</h3>
                  <div className={`text-3xl font-bold ${
                    percentageScore >= 70 ? 'text-green-500' : 
                    percentageScore >= 40 ? 'text-amber-500' : 
                    'text-red-500'
                  }`}>
                    {(attempt.totalScore || 0).toFixed(1)}/{attempt.maxScore} 
                  </div>
                </div>
                <Progress 
                  value={percentageScore} 
                  className={`h-3 mb-2 ${
                    percentageScore >= 70 ? '[&>div]:bg-green-500' : 
                    percentageScore >= 40 ? '[&>div]:bg-amber-500' : 
                    '[&>div]:bg-red-500'
                  }`}
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>0%</span>
                  <span>{percentageScore.toFixed(1)}%</span>
                  <span>100%</span>
                </div>
              </div>
              
              <div className="border rounded-lg p-4 flex">
                <div className={`text-7xl font-bold ${grade.color} mr-8 flex items-center justify-center w-28`}>
                  {grade.letter}
                </div>
                <div className="flex flex-col justify-center">
                  <div className="mb-2">
                    <div className="text-sm text-muted-foreground">Time Taken</div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-1.5 text-muted-foreground" />
                      {attempt.startTime && attempt.endTime ? (
                        <span>
                          {Math.round((new Date(attempt.endTime).getTime() - new Date(attempt.startTime).getTime()) / (60 * 1000))} minutes
                        </span>
                      ) : (
                        <span>N/A</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Questions</div>
                    <div className="flex items-center">
                      <FileText className="h-4 w-4 mr-1.5 text-muted-foreground" />
                      <span>{questionsWithResponses.length} questions</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium mb-4">Performance by Question Type</h3>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={typePerformanceData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip formatter={(value) => [`${typeof value === 'number' ? value.toFixed(1) : value}%`, 'Score']} />
                      <Legend />
                      <Bar dataKey="percentage" name="Percentage Score" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-4">Question Results</h3>
                <div className="h-[300px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [value, 'Questions']} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Detailed Question Review */}
        <Card>
          <CardHeader>
            <CardTitle>Question Review</CardTitle>
            <CardDescription>
              Review your answers and see the correct solutions
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Tabs defaultValue={Object.keys(sectionQuestions)[0]}>
              <TabsList className="grid grid-cols-2 mb-4 w-full md:w-auto md:inline-flex">
                {Object.keys(sectionQuestions).map((sectionId) => (
                  <TabsTrigger key={sectionId} value={sectionId}>
                    Section {sectionId}
                  </TabsTrigger>
                ))}
              </TabsList>
              
              {Object.entries(sectionQuestions).map(([sectionId, questions]) => (
                <TabsContent key={sectionId} value={sectionId} className="space-y-6">
                  {questions.map((question) => {
                    const response = responseMap.get(question.id);
                    return (
                      <div key={question.id} className="border rounded-lg overflow-hidden">
                        <div className="flex justify-between items-start p-4 bg-muted/30">
                          <div>
                            <h3 className="font-medium flex items-center">
                              Question {question.questionNumber || (question.order !== undefined ? question.order + 1 : question.id)}
                              <span className="ml-2 text-xs bg-muted px-2 py-0.5 rounded-full">
                                {question.marks} mark{question.marks > 1 ? 's' : ''}
                              </span>
                              <span className="ml-2 text-xs bg-muted px-2 py-0.5 rounded-full capitalize">
                                {question.difficulty?.toLowerCase() || 'medium'}
                              </span>
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              Type: {question.type.replace(/_/g, ' ')}
                            </p>
                          </div>
                          
                          <div>
                            {response?.isCorrect === true && (
                              <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 flex items-center">
                                <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                Correct
                              </Badge>
                            )}
                            {response?.isCorrect === false && (
                              <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200 flex items-center">
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                                Incorrect
                              </Badge>
                            )}
                            {response?.isCorrect === null && response && (
                              <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200 flex items-center">
                                <HelpCircle className="h-3.5 w-3.5 mr-1" />
                                Needs Grading
                              </Badge>
                            )}
                            {!response && (
                              <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-200 flex items-center">
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                                Not Answered
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-4">
                          <div className="mb-4 whitespace-pre-line">
                            {question.content || 
                             question.text || 
                             (question.question && typeof question.question === 'string' 
                               ? question.question 
                               : "Question text not available")}
                          </div>
                          
                          <Separator className="my-4" />
                          
                          <div className="space-y-4">
                            <div>
                              <h4 className="text-sm font-medium text-muted-foreground mb-2">Your Answer:</h4>
                              <div className="bg-muted/30 p-3 rounded-md">
                                {response?.response ? (
                                  question.type === "MCQ_SINGLE" && question.options ? (
                                    question.options.choices && Array.isArray(question.options.choices) ? (
                                      // For choices array format
                                      <span>
                                        {question.options.choices.find(c => c.id === response.response)?.text || response.response}
                                      </span>
                                    ) : (
                                      // For object format
                                      <span>{question.options[response.response] || response.response}</span>
                                    )
                                  ) : (
                                    <span>{response.response}</span>
                                  )
                                ) : (
                                  <span className="text-muted-foreground italic">No answer provided</span>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex items-center text-sm">
                              <span className="font-medium mr-2">Your score:</span>
                              <span className={`${
                                (response?.score || 0) === question.marks ? 'text-green-500' :
                                (response?.score || 0) > 0 ? 'text-amber-500' : 'text-red-500'
                              }`}>
                                {response?.score || 0}/{question.marks}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
          
          <CardFooter className="border-t pt-6">
            <Button variant="outline" onClick={() => navigate("/student/dashboard")}>
              Back to Dashboard
            </Button>
            
            <Button variant="outline" onClick={() => navigate(`/student/paper/${paperId}`)}>
              View Paper
            </Button>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
}