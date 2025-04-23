import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { BarChart3, BookCheck, FileText, Users } from "lucide-react";

interface AnalyticsData {
  stats: {
    totalPapers: number;
    totalQuestions: number;
    totalFaculty: number;
    papersThisMonth: number;
    percentageIncrease: number;
  };
  recentPapers: any[];
  recentActivities: any[];
  papersBySubject: {
    subjectName: string;
    count: number;
  }[];
}

export default function AnalyticsIndex() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        setIsLoading(true);
        const res = await apiRequest(
          "GET", 
          `/api/analytics/dashboard${user?.instituteId ? `?instituteId=${user.instituteId}` : ''}`
        );
        const data = await res.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error("Error fetching analytics data:", error);
        toast({
          title: "Error",
          description: "Failed to load analytics data",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchAnalyticsData();
  }, [user, toast]);

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold tracking-tight">Analytics & Reporting</h1>
        <p className="text-muted-foreground mt-2">
          View statistics, reports, and activity for your question papers and exam system.
        </p>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="papers">Papers</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Question Papers</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData?.stats?.totalPapers || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {analyticsData?.stats?.papersThisMonth || 0} created this month
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Question Bank Size</CardTitle>
                  <BookCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData?.stats?.totalQuestions || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Questions in the database
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Faculty Members</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData?.stats?.totalFaculty || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Active users
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Papers This Month</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsData?.stats?.papersThisMonth || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {analyticsData?.stats?.percentageIncrease !== undefined
                      ? (analyticsData.stats.percentageIncrease > 0 
                        ? `+${analyticsData.stats.percentageIncrease}%` 
                        : analyticsData.stats.percentageIncrease < 0 
                          ? `${analyticsData.stats.percentageIncrease}%` 
                          : '0%')
                      : '0%'} from last month
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="papers" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Question Papers</CardTitle>
                <CardDescription>
                  The latest question papers created in your institution
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading paper data...</div>
                ) : analyticsData?.recentPapers && analyticsData.recentPapers.length > 0 ? (
                  <div className="space-y-4">
                    {analyticsData.recentPapers.map((paper) => (
                      <div key={paper.id} className="flex items-center justify-between border-b pb-3">
                        <div>
                          <div className="font-medium">{paper.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {paper.totalMarks} marks | {paper.duration} min | {new Date(paper.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-sm bg-secondary px-2 py-1 rounded">
                          {paper.status}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No question papers found
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="activity" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activities</CardTitle>
                <CardDescription>
                  Latest activity log across your institution
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading activity data...</div>
                ) : analyticsData?.recentActivities && analyticsData.recentActivities.length > 0 ? (
                  <div className="space-y-4">
                    {analyticsData.recentActivities.map((activity, index) => (
                      <div key={index} className="flex items-start gap-4 border-b pb-3">
                        <div className="mt-1 p-2 bg-secondary rounded-full">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-medium">{activity.action}</div>
                          <div className="text-sm text-muted-foreground">
                            By {activity.userName} | {new Date(activity.createdAt).toLocaleString()}
                          </div>
                          {activity.details && (
                            <div className="text-sm mt-1">
                              {JSON.stringify(activity.details)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No activity logs found
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}