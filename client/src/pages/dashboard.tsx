import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, FileText, FilePlus, Layers, Clock, Activity, Users, Building2, UserCheck, Mail, Settings, TrendingUp, Database, Target, Award, BarChart3 } from "lucide-react";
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

// Beautiful enhanced colors for charts
const COLORS = [
  "hsl(268, 100%, 70%)", // Bright Purple
  "hsl(200, 100%, 60%)", // Sky Blue
  "hsl(150, 80%, 50%)",  // Emerald Green
  "hsl(45, 100%, 55%)",  // Golden Yellow
  "hsl(355, 85%, 65%)",  // Coral Red
  "hsl(280, 100%, 75%)", // Bright Pink
  "hsl(210, 100%, 65%)", // Bright Blue
  "hsl(145, 85%, 55%)",  // Fresh Green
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

    const gradients = ["primary", "secondary", "accent", "warm", "cool", "success", "warning", "danger"] as const;
    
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
                <div key={activity.id} className="flex items-start space-x-4 p-4 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-secondary/5 transition-all duration-300 border border-transparent hover:border-primary/20">
                  <div className={`rounded-full p-3 text-white transform hover:scale-110 transition-transform duration-300 ${index % 4 === 0 ? 'bg-gradient-to-br from-violet-500 to-purple-500 shadow-lg shadow-purple-500/30' : index % 4 === 1 ? 'bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg shadow-blue-500/30' : index % 4 === 2 ? 'bg-gradient-to-br from-emerald-500 to-green-500 shadow-lg shadow-green-500/30' : 'bg-gradient-to-br from-orange-500 to-pink-500 shadow-lg shadow-orange-500/30'}`}>
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">
                      {activity.action}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1 font-medium">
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
                <div key={paper.id} className="p-4 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-secondary/5 transition-all duration-300 border-l-4 border-gradient-to-b from-primary to-secondary hover:border-l-8">
                  <Link to={`/paper-generator/${paper.id}`}>
                    <p className="font-semibold hover:text-transparent hover:bg-gradient-to-r hover:from-primary hover:to-secondary hover:bg-clip-text transition-all duration-300">{paper.title}</p>
                  </Link>
                  <div className="flex justify-between items-center mt-3">
                    <p className="text-sm text-muted-foreground font-medium">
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
        <Card className="card-hover-glow border-0 bg-gradient-to-br from-background to-background/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-foreground">
              <div className="p-2 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
                <Database className="h-5 w-5" />
              </div>
              Question Types Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {questionTypeChartData.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                    <Database className="h-8 w-8" />
                  </div>
                  <p>No data available</p>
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
                      outerRadius={90}
                      innerRadius={30}
                      fill="#8884d8"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {questionTypeChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => [`${value} Questions`, ""]} 
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover-glow border-0 bg-gradient-to-br from-background to-background/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-foreground">
              <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-500 text-white">
                <BarChart3 className="h-5 w-5" />
              </div>
              Difficulty Level Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {questionDifficultyChartData.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                    <BarChart3 className="h-8 w-8" />
                  </div>
                  <p>No data available</p>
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
                      outerRadius={90}
                      innerRadius={30}
                      fill="#8884d8"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {questionDifficultyChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => [`${value} Questions`, ""]} 
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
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
      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Welcome Header with Gradient */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-blue-500 p-8 text-white shadow-2xl shadow-purple-500/25">
          <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent"></div>
          <div className="relative flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                Welcome back, {user?.name || 'User'}! 👋
              </h1>
              <p className="text-xl text-white/90 mb-4">
                Here's what's happening with your question papers today.
              </p>
              <div className="flex items-center space-x-6 text-sm text-white/80">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full pulse-soft"></div>
                  <span>System Online</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>{format(new Date(), "MMM d, yyyy 'at' h:mm a")}</span>
                </div>
              </div>
            </div>
            <Button 
              variant="secondary" 
              size="lg"
              asChild
              className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm"
            >
              <Link to="/paper-generator/create">
                <FilePlus className="w-5 h-5 mr-2" />
                Create New Paper
              </Link>
            </Button>
          </div>
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        </div>

        {renderInstituteSelector()}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full md:w-auto grid-cols-2 md:grid-cols-3 gap-2 bg-gradient-to-r from-muted to-muted/50 p-1">
            <TabsTrigger value="overview" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-white">
              📊 Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-white">
              📈 Analytics
            </TabsTrigger>
            <TabsTrigger value="activity" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-white">
              ⚡ Activity
            </TabsTrigger>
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