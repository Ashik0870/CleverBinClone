import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import { 
  Users, 
  Building2, 
  Mail, 
  Settings,
  UserCheck,
  TrendingUp,
  Activity,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import SidebarNavigation from '@/components/layout/sidebar-navigation';

const adminCards = [
  {
    title: 'Users Management',
    description: 'Manage system users, roles, and permissions',
    href: '/administration/users',
    icon: Users,
    color: 'bg-blue-500',
    stats: { total: '1,234', active: '1,180' }
  },
  {
    title: 'Institutes',
    description: 'Manage educational institutions and settings',
    href: '/administration/institutes',
    icon: Building2,
    color: 'bg-green-500',
    stats: { total: '45', active: '42' }
  },
  {
    title: 'Faculty Assignments',
    description: 'Assign subjects and manage faculty permissions',
    href: '/administration/faculty-assignments',
    icon: UserCheck,
    color: 'bg-purple-500',
    stats: { total: '89', pending: '12' }
  },
  {
    title: 'Email Notifications',
    description: 'Configure and send email communications',
    href: '/administration/email-notifications',
    icon: Mail,
    color: 'bg-orange-500',
    stats: { sent: '2,456', today: '124' }
  },
  {
    title: 'System Settings',
    description: 'Configure global system parameters',
    href: '/administration/settings',
    icon: Settings,
    color: 'bg-gray-500',
    stats: { status: 'Healthy', uptime: '99.9%' }
  }
];

const recentActivities = [
  {
    id: 1,
    action: 'New user registered',
    details: 'John Doe joined as Faculty',
    timestamp: '2 minutes ago',
    type: 'success'
  },
  {
    id: 2,
    action: 'Email notification sent',
    details: 'Paper published notification to 45 students',
    timestamp: '15 minutes ago',
    type: 'info'
  },
  {
    id: 3,
    action: 'Faculty assignment updated',
    details: 'Mathematics subject assigned to Dr. Smith',
    timestamp: '1 hour ago',
    type: 'success'
  },
  {
    id: 4,
    action: 'System backup completed',
    details: 'Daily backup completed successfully',
    timestamp: '2 hours ago',
    type: 'success'
  }
];

export default function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-background">
      <SidebarNavigation />
      
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Administration Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {user?.name}. Manage your institution efficiently.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="text-green-600">
              <CheckCircle className="h-3 w-3 mr-1" />
              System Healthy
            </Badge>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">1,234</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+12%</span> from last month
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Institutes</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">42</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+3</span> new this month
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Emails Sent Today</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">124</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-blue-600">2,456</span> total this month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Admin Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.href} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${card.color} text-white`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{card.title}</CardTitle>
                      <CardDescription>{card.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-muted-foreground">
                      {Object.entries(card.stats).map(([key, value]) => (
                        <div key={key}>
                          <span className="capitalize">{key}:</span> <span className="font-medium">{value}</span>
                        </div>
                      ))}
                    </div>
                    <Link href={card.href}>
                      <Button size="sm">
                        Manage
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Recent System Activity</span>
            </CardTitle>
            <CardDescription>
              Latest administrative actions and system events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center space-x-3 p-3 rounded-lg bg-muted/50">
                  <div className={`p-1 rounded-full ${
                    activity.type === 'success' ? 'bg-green-100 text-green-600' :
                    activity.type === 'info' ? 'bg-blue-100 text-blue-600' :
                    'bg-yellow-100 text-yellow-600'
                  }`}>
                    {activity.type === 'success' ? <CheckCircle className="h-3 w-3" /> :
                     activity.type === 'info' ? <TrendingUp className="h-3 w-3" /> :
                     <AlertCircle className="h-3 w-3" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.details}</p>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {activity.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}