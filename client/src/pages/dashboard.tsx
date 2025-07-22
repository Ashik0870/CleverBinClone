import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, FileText, FilePlus, Layers, Clock, Activity, Users, Building2, UserCheck, Mail, Settings, TrendingUp, Database, Target, Award } from "lucide-react";
import { GradientCard } from "@/components/ui/gradient-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useDashboard, useAnalytics } from "@/hooks/use-dashboard";
import { useInstitutes } from "@/hooks/use-institutes";
import { useAuth } from "@/hooks/use-auth";
import { USER_ROLES } from "@shared/schema";
import { format } from "date-fns";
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
  Cell,
} from "recharts";

// Enhanced colors for charts with theme support
const COLORS = [
  "hsl(262, 83%, 58%)", // Purple
  "hsl(196, 93%, 49%)", // Blue  
  "hsl(142, 76%, 36%)", // Green
  "hsl(45, 93%, 47%)",  // Yellow
  "hsl(0, 84%, 60%)",   // Red
  "hsl(280, 100%, 70%)" // Pink
];

const Dashboard = () => {
  const { user } = useAuth();
  const { institutes, getInstitutes } = useInstitutes();
  const [selectedInstitute, setSelectedInstitute] = useState<number | undefined>(
    user?.role === USER_ROLES.SUPER_ADMIN ? undefined : user?.instituteId
  );
  const [activeTab, setActiveTab] = useState("overview");

  // Load institutes on mount
  useEffect(() => {
    getInstitutes();
  }, [getInstitutes]);

  // Update selected institute when user or institutes change
  useEffect(() => {
    if (user?.role !== USER_ROLES.SUPER_ADMIN && user?.instituteId) {
      setSelectedInstitute(user.instituteId);
    } else if (institutes && institutes.length > 0 && !selectedInstitute) {
      setSelectedInstitute(institutes[0].id);
    }
  }, [user, institutes, selectedInstitute]);

  // Fetch dashboard data
  const { data: dashboardData, isLoading: isDashboardLoading } = useDashboard(selectedInstitute);
  
  // Fetch analytics data
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useAnalytics(selectedInstitute);

  // Format chart data
  const questionTypeChartData = dashboardData?.questionsByType?.map(item => ({
    name: formatQuestionType(item.type),
    value: item.count,
  })) || [];

  const questionDifficultyChartData = dashboardData?.questionsByDifficulty?.map(item => ({
    name: formatDifficulty(item.difficulty),
    value: item.count,
  })) || [];

  const paperTrendsData = analyticsData?.trendsOverTime?.papers?.map(item => ({
    month: format(new Date(item.month), "MMM yyyy"),
    Papers: item.count,
  })) || [];

  const questionTrendsData = analyticsData?.trendsOverTime?.questions?.map(item => ({
    month: format(new Date(item.month), "MMM yyyy"),
    Questions: item.count,
  })) || [];

  // Helper function to format question types
  function formatQuestionType(type: string): string {
    if (!type) return "Unknown";
    
    const typeMap: Record<string, string> = {
      MCQ_SINGLE: "Single Choice",
      MCQ_MULTIPLE: "Multiple Choice",
      FILL_IN_BLANK: "Fill in Blank",
      SHORT_ANSWER: "Short Answer",
      LONG_ANSWER: "Long Answer",
      TRUE_FALSE: "True/False",
      MATCH_FOLLOWING: "Match Following",
    };
    
    return typeMap[type.toUpperCase()] || type.replace(/_/g, " ");
  }

  // Helper function to format difficulty
  function formatDifficulty(difficulty: string): string {
    if (!difficulty) return "Unknown";
    
    return difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase();
  }

  // Render institute selector for super admin
  const renderInstituteSelector = () => {
    if (user?.role !== USER_ROLES.SUPER_ADMIN) return null;

    return (
      <div className="flex justify-end mb-4">
        <Select
          value={selectedInstitute?.toString()}
          onValueChange={(value) => setSelectedInstitute(parseInt(value))}
        >
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="Select Institute" />
          </SelectTrigger>
          <SelectContent>
            {institutes?.map((institute) => (
              <SelectItem key={institute.id} value={institute.id.toString()}>
                {institute.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  // Render summary cards
  const renderSummaryCards = () => {
    if (isDashboardLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-16" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-4 w-3/4" />
              </CardFooter>
            </Card>
          ))}
        </div>
      );
    }

    const summaryCards = [
      {
        title: "Subjects",
        value: dashboardData?.counts.subjects || 0,
        icon: BookOpen,
        link: "/subjects",
        description: "Total subjects",
      },
      {
        title: "Questions",
        value: dashboardData?.counts.questions || 0,
        icon: Database,
        link: "/question-bank",
        description: "Question bank",
      },
      {
        title: "Papers",
        value: dashboardData?.counts.papers || 0,
        icon: FileText,
        link: "/paper-generator",
        description: "Generated papers",
      },
      {
        title: "Templates",
        value: dashboardData?.counts.templates || 0,
        icon: Layers,
        link: "/templates",
        description: "Paper templates",
      },
    ];

    // Add email settings card for admins
    if (user?.role === USER_ROLES.SUPER_ADMIN || user?.role === USER_ROLES.INSTITUTE_ADMIN) {
      summaryCards.push({
        title: "Email Settings",
        value: "Configure",
        icon: Mail,
        link: "/administration/email-notifications",
        description: "Notification setup",
      });
    }

    const gradients = ["primary", "secondary", "accent", "warm", "cool", "success"] as const;
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {summaryCards.map((card, index) => (
          <Link key={card.title} to={card.link}>
            <GradientCard
              title={card.title}
              value={card.value}
              icon={card.icon}
              gradient={gradients[index % gradients.length]}
              className="cursor-pointer"
              description={card.description}
            />
          </Link>
        ))}
      </div>
    );
  };

  // Render recent activities
  const renderRecentActivities = () => {
    if (isDashboardLoading) {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Activity className="h-5 w-5" /> Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-start space-x-4 mb-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      );
    }

    const activities = dashboardData?.recentActivities || [];

    return (
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2 text-foreground">
            <div className="p-2 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 text-white">
              <Activity className="h-5 w-5" />
            </div>
            Recent Activities
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
                <Clock className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No recent activities</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={activity.id} className="flex items-start space-x-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className={`rounded-full p-2 text-white ${index % 2 === 0 ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-gradient-to-r from-green-500 to-blue-500'}`}>
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {activity.action}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {activity.timestamp ? format(new Date(activity.timestamp), "MMM d, yyyy 'at' h:mm a") : 'Unknown date'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  // Render recent papers
  const renderRecentPapers = () => {
    if (isDashboardLoading) {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <FilePlus className="h-5 w-5" /> Recent Question Papers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="mb-4">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </CardContent>
        </Card>
      );
    }

    const papers = dashboardData?.recentPapers || [];

    return (
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2 text-foreground">
            <div className="p-2 rounded-lg bg-gradient-to-r from-green-500 to-blue-500 text-white">
              <FilePlus className="h-5 w-5" />
            </div>
            Recent Question Papers
          </CardTitle>
        </CardHeader>
        <CardContent>
          {papers.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No recent papers</p>
            </div>
          ) : (
            <div className="space-y-4">
              {papers.map((paper, index) => (
                <div key={paper.id} className="p-3 rounded-lg hover:bg-muted/50 transition-colors border-l-4 border-primary/30">
                  <Link to={`/paper-generator/${paper.id}`}>
                    <p className="font-medium hover:text-primary transition-colors">{paper.title}</p>
                  </Link>
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-sm text-muted-foreground">
                      {paper.createdAt ? format(new Date(paper.createdAt), "MMM d, yyyy") : 'Unknown date'}
                    </p>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        paper.status === "DRAFT"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {paper.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button variant="outline" asChild className="w-full">
            <Link to="/paper-generator">View All Papers</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  };

  // Render question distribution charts
  const renderQuestionDistribution = () => {
    if (isAnalyticsLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-1/2" />
            </CardHeader>
            <CardContent className="h-[300px]">
              <Skeleton className="h-full w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-1/2" />
            </CardHeader>
            <CardContent className="h-[300px]">
              <Skeleton className="h-full w-full" />
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Question Types Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {questionTypeChartData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No data available
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={questionTypeChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {questionTypeChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} Questions`, ""]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Difficulty Level Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {questionDifficultyChartData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No data available
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={questionDifficultyChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {questionDifficultyChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} Questions`, ""]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render time trends charts
  const renderTimeTrends = () => {
    if (isAnalyticsLoading) {
      return (
        <Card className="mb-8">
          <CardHeader>
            <Skeleton className="h-5 w-1/2" />
          </CardHeader>
          <CardContent className="h-[400px]">
            <Skeleton className="h-full w-full" />
          </CardContent>
        </Card>
      );
    }

    const hasData = paperTrendsData.length > 0 || questionTrendsData.length > 0;

    return (
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Activity Over Time</CardTitle>
          <CardDescription>Papers and questions created in the last 6 months</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px]">
            {!hasData ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                No data available for the selected time period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    paperTrendsData.map(paperData => {
                      const matchingQuestion = questionTrendsData.find(
                        q => q.month === paperData.month
                      );
                      return {
                        month: paperData.month,
                        Papers: paperData.Papers,
                        Questions: matchingQuestion?.Questions || 0,
                      };
                    }) || []
                  }
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Questions" fill="#8884d8" />
                  <Bar dataKey="Papers" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Render top subjects
  const renderTopSubjects = () => {
    if (isAnalyticsLoading) {
      return (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-1/2" />
          </CardHeader>
          <CardContent>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="mb-4">
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-2 w-3/4" />
              </div>
            ))}
          </CardContent>
        </Card>
      );
    }

    const topSubjects = analyticsData?.topSubjects || [];

    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Subjects by Questions</CardTitle>
        </CardHeader>
        <CardContent>
          {topSubjects.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No subjects data available</p>
          ) : (
            <div className="space-y-4">
              {topSubjects.map((subject, index) => (
                <div key={index}>
                  <div className="flex justify-between">
                    <p className="font-medium">{subject.name}</p>
                    <p>{subject.question_count} Questions</p>
                  </div>
                  <div className="w-full bg-secondary h-2 mt-1 rounded-full">
                    <div
                      className="bg-primary h-2 rounded-full"
                      style={{
                        width: `${
                          (subject.question_count /
                            (topSubjects[0]?.question_count || 1)) *
                          100
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  // Render most active users
  const renderActiveUsers = () => {
    if (isAnalyticsLoading) {
      return (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-1/2" />
          </CardHeader>
          <CardContent>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between mb-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </CardContent>
        </Card>
      );
    }

    const activeUsers = analyticsData?.activeUsers || [];

    return (
      <Card>
        <CardHeader>
          <CardTitle>Most Active Users</CardTitle>
        </CardHeader>
        <CardContent>
          {activeUsers.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No user activity data available</p>
          ) : (
            <div className="space-y-4">
              {activeUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between">
                  <p className="font-medium">{user.name}</p>
                  <span className="bg-primary/10 text-primary px-2 py-1 rounded text-xs">
                    {user.activity_count} activities
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <Button variant="default" asChild>
            <Link to="/paper-generator/create">Create New Paper</Link>
          </Button>
        </div>

        {renderInstituteSelector()}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full md:w-auto grid-cols-2 md:grid-cols-3 gap-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {renderSummaryCards()}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderRecentPapers()}
              {renderRecentActivities()}
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {renderQuestionDistribution()}
            {renderTimeTrends()}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderTopSubjects()}
              {renderActiveUsers()}
            </div>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <div className="grid grid-cols-1 gap-6">
              {renderRecentActivities()}
              {renderRecentPapers()}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;