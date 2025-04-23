import { useAuth } from "@/hooks/use-auth";
import { useStudent } from "@/hooks/use-student";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, BookOpen, Clock, FileCheck2 } from "lucide-react";
import { format } from "date-fns";
import { Link, useLocation } from "wouter";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

export default function StudentDashboard() {
  const { user } = useAuth();
  const { 
    availablePapers, 
    isPapersLoading, 
    studentAttempts, 
    isAttemptsLoading,
    performance,
    isPerformanceLoading
  } = useStudent();

  const [, navigate] = useLocation();
  
  // Redirect if not a student
  useEffect(() => {
    if (user && user.role !== "STUDENT") {
      navigate("/");
    }
  }, [user, navigate]);

  // Prepare performance data for charts
  const subjectPerformanceData = performance?.subjects || [];
  const questionTypeData = performance ? Object.entries(performance.questionTypes || {}).map(
    ([type, data]) => ({
      name: type,
      value: data.percentage
    })
  ) : [];

  // Colors for pie chart
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#a4de6c'];

  return (
    <DashboardLayout>
      <div className="px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Student Dashboard</h1>
        
        {(isPapersLoading || isAttemptsLoading || isPerformanceLoading) && (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Performance Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Total Attempts</CardTitle>
              <CardDescription>Papers you've attempted</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center">
                <FileCheck2 className="mr-2 h-6 w-6 text-primary" />
                {performance?.totalAttempts || 0}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Average Score</CardTitle>
              <CardDescription>Your overall performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center">
                {performance?.averageScore ? (
                  <span className={`${performance.averageScore > 70 ? 'text-green-500' : performance.averageScore > 40 ? 'text-amber-500' : 'text-red-500'}`}>
                    {performance.averageScore.toFixed(1)}%
                  </span>
                ) : (
                  <span>-</span>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Available Papers</CardTitle>
              <CardDescription>Papers you can attempt</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center">
                <BookOpen className="mr-2 h-6 w-6 text-primary" />
                {availablePapers?.length || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance by Subject */}
        {subjectPerformanceData.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Performance by Subject</CardTitle>
              <CardDescription>Your average scores across different subjects</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectPerformanceData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subjectName" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${value.toFixed(1)}%`, 'Score']} />
                    <Legend />
                    <Bar dataKey="averageScore" name="Average Score %" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Performance by Question Type */}
        {questionTypeData.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Performance by Question Type</CardTitle>
              <CardDescription>How well you do on different types of questions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={questionTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {questionTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value.toFixed(1)}%`, 'Score']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Attempts */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Recent Attempts</CardTitle>
            <CardDescription>Your most recent quiz attempts</CardDescription>
          </CardHeader>
          <CardContent>
            {performance?.recentAttempts && performance.recentAttempts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Paper</th>
                      <th className="text-left p-2">Subject</th>
                      <th className="text-left p-2">Date</th>
                      <th className="text-left p-2">Score</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performance.recentAttempts.map((attempt) => (
                      <tr key={attempt.id} className="border-b hover:bg-muted/50">
                        <td className="p-2">{attempt.paperTitle}</td>
                        <td className="p-2">{attempt.subjectName}</td>
                        <td className="p-2">{format(new Date(attempt.date), 'MMM dd, yyyy')}</td>
                        <td className="p-2">
                          <span className={`font-medium ${attempt.percentage > 70 ? 'text-green-500' : attempt.percentage > 40 ? 'text-amber-500' : 'text-red-500'}`}>
                            {attempt.score}/{attempt.maxScore} ({attempt.percentage.toFixed(1)}%)
                          </span>
                        </td>
                        <td className="p-2 text-right">
                          <Link href={`/student/results/${attempt.id}`}>
                            <Button size="sm" variant="outline">View Results</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted-foreground py-4 text-center">
                You haven't attempted any quizzes yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Available Papers */}
        <Card>
          <CardHeader>
            <CardTitle>Available Papers</CardTitle>
            <CardDescription>Start a new attempt on these papers</CardDescription>
          </CardHeader>
          <CardContent>
            {availablePapers && availablePapers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Title</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-left p-2">Duration</th>
                      <th className="text-left p-2">Total Marks</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availablePapers.map((paper) => {
                      // Check if student has already attempted this paper
                      const hasAttempt = studentAttempts.some(a => 
                        a.paperId === paper.id && a.status === "COMPLETED"
                      );
                      const inProgressAttempt = studentAttempts.find(a => 
                        a.paperId === paper.id && (a.status === "STARTED" || a.status === "IN_PROGRESS")
                      );
                      
                      return (
                        <tr key={paper.id} className="border-b hover:bg-muted/50">
                          <td className="p-2">{paper.title}</td>
                          <td className="p-2">{paper.type}</td>
                          <td className="p-2">
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-1" />
                              {paper.duration} min
                            </div>
                          </td>
                          <td className="p-2">{paper.totalMarks}</td>
                          <td className="p-2">
                            {paper.status === "PUBLISHED" ? (
                              <Badge className="bg-green-500">Published</Badge>
                            ) : (
                              <Badge variant="outline">Draft</Badge>
                            )}
                          </td>
                          <td className="p-2 text-right">
                            {inProgressAttempt ? (
                              <Link href={`/student/attempt/${inProgressAttempt.id}`}>
                                <Button size="sm" variant="default">Continue</Button>
                              </Link>
                            ) : (
                              <Link href={hasAttempt ? `/student/paper/${paper.id}` : `/student/paper/${paper.id}`}>
                                <Button size="sm" variant={hasAttempt ? "outline" : "default"}>
                                  {hasAttempt ? "View Paper" : "Start Quiz"}
                                </Button>
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted-foreground py-4 text-center">
                No papers are available for you at the moment.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}