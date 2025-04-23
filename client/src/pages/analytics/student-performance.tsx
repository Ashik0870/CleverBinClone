import { useAuth } from "@/hooks/use-auth";
import { useStudentAnalytics } from "@/hooks/use-student-analytics";
import { useInstitutes } from "@/hooks/use-institutes";
import { useParams, Link, useLocation } from "wouter";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, UserCircle, FileText, Calendar, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useState } from "react";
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

export default function StudentPerformance() {
  const { user } = useAuth();
  const { studentId } = useParams<{ studentId: string }>();
  const parsedStudentId = parseInt(studentId);
  
  const { institutes, isLoading: isInstitutesLoading } = useInstitutes();
  const [selectedInstituteId, setSelectedInstituteId] = useState<number | null>(null);
  
  // Get student performance data
  const {
    getStudentPerformance,
    getDashboardAnalytics
  } = useStudentAnalytics();
  
  const {
    data: studentPerformance,
    isLoading: isStudentLoading,
    error: studentError
  } = getStudentPerformance(parsedStudentId);
  
  // Set institute from student data or user's institute
  useEffect(() => {
    if (studentPerformance?.student) {
      setSelectedInstituteId(studentPerformance.student.instituteId);
    } else if (user && user.instituteId) {
      setSelectedInstituteId(user.instituteId);
    } else if (institutes && institutes.length > 0) {
      setSelectedInstituteId(institutes[0].id);
    }
  }, [studentPerformance, user, institutes]);
  
  // Get institute analytics for context
  const {
    data: instituteAnalytics,
    isLoading: isInstituteAnalyticsLoading
  } = getDashboardAnalytics(selectedInstituteId || 0);
  
  // Redirect if not authorized
  const isAdminOrFaculty = user && (
    user.role === "SUPER_ADMIN" || 
    user.role === "INSTITUTE_ADMIN" || 
    user.role === "FACULTY"
  );
  
  const [, navigate] = useLocation();

  // Redirect if not admin or faculty
  useEffect(() => {
    if (!isAdminOrFaculty) {
      navigate("/");
    }
  }, [isAdminOrFaculty, navigate]);
  
  // Check institute access (except super admin)
  const hasInstituteAccess = user && (
    user.role === "SUPER_ADMIN" || 
    (studentPerformance?.student && user.instituteId === studentPerformance.student.instituteId)
  );
  
  useEffect(() => {
    if (studentPerformance && !hasInstituteAccess) {
      navigate("/analytics");
    }
  }, [studentPerformance, hasInstituteAccess, navigate]);
  
  // Handle loading states
  if (isStudentLoading || isInstitutesLoading || isInstituteAnalyticsLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Handle error or not found
  if (studentError || !studentPerformance) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle>Student Not Found</CardTitle>
              <CardDescription>
                The student you're looking for could not be found, or you don't have access to view their data.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p>Please check that you have the correct student ID and try again.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" onClick={() => navigate("/analytics")}>
                Go Back
              </Button>
            </CardFooter>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  // Prepare chart data
  const subjectPerformanceData = studentPerformance.subjects || [];
  
  const questionTypeData = Object.entries(studentPerformance.questionTypes || {}).map(([type, data]) => ({
    name: type.replace(/_/g, ' '),
    percentage: data.percentage,
    correct: data.correct,
    total: data.total
  }));
  
  // Calculate ranking among students if possible
  let studentRank = "N/A";
  let outOfTotal = 0;
  
  if (instituteAnalytics?.studentPerformance) {
    const sortedStudents = [...instituteAnalytics.studentPerformance]
      .sort((a, b) => b.averageScore - a.averageScore);
    
    outOfTotal = sortedStudents.length;
    const index = sortedStudents.findIndex(s => s.studentId === parsedStudentId);
    
    if (index !== -1) {
      studentRank = `${index + 1}`;
    }
  }
  
  // Define colors for charts
  const COLORS = ['#4CAF50', '#2196F3', '#FFC107', '#F44336', '#9C27B0', '#3F51B5'];
  
  return (
    <DashboardLayout>
      <div className="px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold">Student Performance</h1>
            <p className="text-muted-foreground">
              Detailed analysis of {studentPerformance.student.name}'s performance
            </p>
          </div>
          
          <Button variant="outline" onClick={() => navigate("/analytics")}>
            Back to Analytics
          </Button>
        </div>
        
        {/* Student Overview */}
        <Card className="mb-8">
          <CardHeader className="pb-2">
            <CardTitle>Student Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <UserCircle className="h-12 w-12" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{studentPerformance.student.name}</h2>
                  <p className="text-muted-foreground">{studentPerformance.student.email}</p>
                  <div className="flex items-center mt-1">
                    <BookOpen className="h-4 w-4 mr-1.5 text-muted-foreground" />
                    <span className="text-sm">
                      {institutes?.find(i => i.id === studentPerformance.student.instituteId)?.name}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-lg p-4">
                  <h3 className="text-sm text-muted-foreground mb-1">Average Score</h3>
                  <div className={`text-2xl font-bold ${
                    studentPerformance.averageScore >= 70 ? 'text-green-500' : 
                    studentPerformance.averageScore >= 40 ? 'text-amber-500' : 
                    'text-red-500'
                  }`}>
                    {studentPerformance.averageScore.toFixed(1)}%
                  </div>
                  <Progress value={studentPerformance.averageScore} className="h-2 mt-2" />
                </div>
                
                <div className="border rounded-lg p-4">
                  <h3 className="text-sm text-muted-foreground mb-1">Total Attempts</h3>
                  <div className="text-2xl font-bold flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-primary" />
                    {studentPerformance.totalAttempts}
                  </div>
                </div>
                
                <div className="border rounded-lg p-4">
                  <h3 className="text-sm text-muted-foreground mb-1">Rank</h3>
                  <div className="text-2xl font-bold">
                    {studentRank} <span className="text-sm text-muted-foreground font-normal">/ {outOfTotal}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Performance Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Performance by Subject</CardTitle>
              <CardDescription>
                Average scores across different subjects
              </CardDescription>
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
          
          <Card>
            <CardHeader>
              <CardTitle>Performance by Question Type</CardTitle>
              <CardDescription>
                Success rate across different question types
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              <div className="h-[300px] w-full">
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
                      dataKey="percentage"
                    >
                      {questionTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value.toFixed(1)}%`, 'Accuracy']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4 w-full">
                {questionTypeData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between border p-2 rounded">
                    <div className="flex items-center">
                      <div className="h-3 w-3 rounded-full mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className="text-sm">{item.name}</span>
                    </div>
                    <span className="text-sm font-medium">{item.correct}/{item.total}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Recent Attempts */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Quiz Attempts</CardTitle>
            <CardDescription>
              The student's most recent quiz results
            </CardDescription>
          </CardHeader>
          <CardContent>
            {studentPerformance.recentAttempts.length > 0 ? (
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
                    {studentPerformance.recentAttempts.map((attempt) => (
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
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/analytics/paper/${attempt.paperId}`}>
                              View Paper Analytics
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted-foreground py-4 text-center">
                This student hasn't attempted any quizzes yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}