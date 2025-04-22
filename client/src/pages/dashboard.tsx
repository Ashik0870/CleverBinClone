import {
  BarChart3,
  FileText,
  Plus,
  User,
  Database,
  BookOpenCheck,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { StatCard } from "@/components/custom/stat-card";
import { ActivityList } from "@/components/custom/activity-list";
import { QuickActionCard } from "@/components/custom/quick-action-card";
import { PaperList } from "@/components/custom/paper-list";
import { GettingStartedGuide } from "@/components/custom/getting-started-guide";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { USER_ROLES } from "@/lib/constants";

export default function Dashboard() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const res = await apiRequest("GET", `/api/analytics/dashboard?instituteId=${user?.instituteId}`);
        const data = await res.json();
        setDashboardData(data);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (user?.instituteId) {
      fetchDashboardData();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const isNewUser = !isLoading && (!dashboardData || dashboardData.stats?.totalPapers === 0);

  return (
    <DashboardLayout>
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
            <div className="inline-flex shadow-sm rounded-md">
              <div className="relative inline-block text-left">
                <a
                  href="/paper-generator/create"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  New Paper
                  <Plus className="ml-2 -mr-0.5 h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 mt-6">
          {isLoading ? (
            <div className="animate-pulse">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-white p-6 rounded-lg shadow h-32"></div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-8">
                <div className="bg-white p-6 rounded-lg shadow h-96 lg:col-span-2"></div>
                <div className="bg-white p-6 rounded-lg shadow h-96"></div>
              </div>
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Papers"
                  value={dashboardData?.stats?.totalPapers || 0}
                  icon={<FileText className="h-6 w-6" />}
                  footerText="View all"
                  footerLink="/paper-generator"
                />
                
                <StatCard
                  title="Total Questions"
                  value={dashboardData?.stats?.totalQuestions || 0}
                  icon={<Database className="h-6 w-6" />}
                  footerText="View all"
                  footerLink="/question-bank"
                />
                
                <StatCard
                  title="Faculty Members"
                  value={dashboardData?.stats?.totalFaculty || 0}
                  icon={<User className="h-6 w-6" />}
                  footerText={user?.role === USER_ROLES.SUPER_ADMIN || user?.role === USER_ROLES.INSTITUTE_ADMIN ? "View all" : undefined}
                  footerLink={user?.role === USER_ROLES.SUPER_ADMIN || user?.role === USER_ROLES.INSTITUTE_ADMIN ? "/administration/users" : undefined}
                />
                
                <StatCard
                  title="Papers Generated"
                  value={dashboardData?.stats?.papersThisMonth || 0}
                  icon={<BarChart3 className="h-6 w-6" />}
                  percentageChange={dashboardData?.stats?.percentageIncrease}
                  percentageText="this month"
                  footerText="View report"
                  footerLink="/analytics"
                />
              </div>
              
              <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Recent Activity */}
                <div className="bg-white shadow rounded-lg lg:col-span-2">
                  <div className="px-6 py-5 border-b border-neutral-200">
                    <h3 className="text-lg leading-6 font-medium text-neutral-900">Recent Activity</h3>
                  </div>
                  <div className="px-6 py-4">
                    <ActivityList
                      activities={dashboardData?.recentActivities || []}
                      viewAllLink="/analytics"
                    />
                  </div>
                </div>
                
                {/* Quick Actions */}
                <div className="bg-white shadow rounded-lg">
                  <div className="px-6 py-5 border-b border-neutral-200">
                    <h3 className="text-lg leading-6 font-medium text-neutral-900">Quick Actions</h3>
                  </div>
                  <div className="px-6 py-5">
                    <ul className="space-y-3">
                      <li>
                        <QuickActionCard
                          icon={<Plus className="h-6 w-6" />}
                          title="Create New Question"
                          href="/question-bank/create"
                        />
                      </li>
                      <li>
                        <QuickActionCard
                          icon={<FileText className="h-6 w-6" />}
                          title="Generate New Paper"
                          href="/paper-generator/create"
                        />
                      </li>
                      <li>
                        <QuickActionCard
                          icon={<BookOpenCheck className="h-6 w-6" />}
                          title="Import Questions"
                          href="/question-bank/import"
                        />
                      </li>
                      {(user?.role === USER_ROLES.SUPER_ADMIN || user?.role === USER_ROLES.INSTITUTE_ADMIN) && (
                        <li>
                          <QuickActionCard
                            icon={<User className="h-6 w-6" />}
                            title="Manage Faculty"
                            href="/administration/users"
                          />
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
              
              {/* Recent Papers */}
              <div className="mt-8">
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <div className="px-6 py-5 border-b border-neutral-200">
                    <h3 className="text-lg leading-6 font-medium text-neutral-900">
                      Recently Generated Papers
                    </h3>
                  </div>
                  <PaperList
                    papers={dashboardData?.recentPapers || []}
                    viewAllLink="/paper-generator"
                  />
                </div>
              </div>
              
              {/* Getting Started Guide - Only for new users */}
              {isNewUser && (
                <div className="mt-8">
                  <GettingStartedGuide tutorialVideoLink="https://www.youtube.com/watch?v=example" />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
