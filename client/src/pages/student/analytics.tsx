import { useAuth } from "@/hooks/use-auth";
import { useStudent } from "@/hooks/use-student";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Award, BarChart2, PieChart, LineChart, AlertTriangle } from "lucide-react";
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart as ReLineChart,
  Line
} from "recharts";

export default function StudentAnalytics() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  
  const {
    performance,
    isPerformanceLoading,
    performanceError,
    studentAttempts
  } = useStudent();
  
  // Redirect if not a student
  useEffect(() => {
    if (user && user.role !== "STUDENT") {
      navigate("/");
    }
  }, [user, navigate]);
  
  // Handle loading state
  if (isPerformanceLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Handle error state
  if (performanceError) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle className="text-red-500 flex items-center">
                <AlertTriangle className="mr-2" />
                Error Loading Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>There was an error loading your performance analytics. Please try again later.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  // If no data yet
  if (!performance || performance.totalAttempts === 0) {
    return (
      <DashboardLayout>
        <div className="px-4 py-8">
          <h1 className="text-3xl font-bold mb-6">My Performance Analytics</h1>
          
          <Card className="mx-auto max-w-4xl">
            <CardHeader>
              <CardTitle>No Data Available</CardTitle>
            </CardHeader>
            <CardContent>
              <p>You haven't completed any quizzes yet.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Complete quizzes to see your performance analytics here.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  // Prepare data for charts
  const subjectPerformanceData = Array.isArray(performance?.subjects) ? 
    performance.subjects.map(subject => ({
      name: subject.subjectName,
      score: subject.averageScore
    })) : [];
  
  // Extract question type performance 
  const typesData = performance?.questionTypes || {};
  const questionTypeData = Object.entries(typesData).map(([type, data]: [string, any]) => ({
    name: type.replace(/_/g, ' '),
    value: data.percentage || 0
  }));
  
  // Prepare time series data from attempts
  const timeSeriesData = Array.isArray(studentAttempts) ? studentAttempts
    .filter(attempt => attempt.status === 'COMPLETED')
    .sort((a, b) => new Date(a.endTime || '').getTime() - new Date(b.endTime || '').getTime())
    .map(attempt => ({
      name: new Date(attempt.endTime || '').toLocaleDateString(),
      score: attempt.totalScore ? (attempt.totalScore / attempt.maxScore) * 100 : 0
    })) : [];
  
  // Define colors for charts
  const COLORS = ['#4CAF50', '#2196F3', '#FFC107', '#F44336'];
  
  return (
    <DashboardLayout>
      <div className="px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">My Performance Analytics</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Score</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {performance?.averageScore ? performance.averageScore.toFixed(1) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Across {performance?.totalAttempts || 0} completed quizzes
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
              <BarChart2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Object.values(typesData).reduce((sum, type: any) => sum + (type.total || 0), 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                {Object.values(typesData).reduce((sum, type: any) => sum + (type.correct || 0), 0)} correct answers
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Best Subject</CardTitle>
              <LineChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {subjectPerformanceData.length > 0 
                  ? subjectPerformanceData.sort((a, b) => b.score - a.score)[0].name 
                  : 'N/A'}
              </div>
              <p className="text-xs text-muted-foreground">
                {subjectPerformanceData.length > 0 
                  ? `${subjectPerformanceData.sort((a, b) => b.score - a.score)[0].score.toFixed(1)}% average` 
                  : 'No subject data available'}
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Subject Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectPerformanceData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${typeof value === 'number' ? value.toFixed(1) : value}%`, 'Score']} />
                    <Legend />
                    <Bar dataKey="score" name="Average Score (%)" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Question Type Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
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
                    <Tooltip formatter={(value) => [`${typeof value === 'number' ? value.toFixed(1) : value}%`, 'Score']} />
                    <Legend />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Progress Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ReLineChart
                  data={timeSeriesData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip formatter={(value) => [`${typeof value === 'number' ? value.toFixed(1) : value}%`, 'Score']} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score (%)"
                    stroke="#4CAF50"
                    activeDot={{ r: 8 }}
                  />
                </ReLineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
