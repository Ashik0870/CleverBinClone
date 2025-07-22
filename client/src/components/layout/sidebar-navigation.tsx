import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';
import { 
  Users, 
  Building2, 
  Settings, 
  UserCheck, 
  Mail,
  BarChart3,
  FileText,
  GraduationCap,
  Home,
  BookOpen,
  ClipboardList,
  Layout,
  User
} from 'lucide-react';
import { cn } from '@/lib/utils';

const adminNavigationItems = [
  {
    title: 'Dashboard',
    href: '/',
    icon: Home,
    description: 'Overview'
  },
  {
    title: 'Users',
    href: '/administration/users',
    icon: Users,
    description: 'Manage users'
  },
  {
    title: 'Institutes',
    href: '/administration/institutes',
    icon: Building2,
    description: 'Manage institutions'
  },
  {
    title: 'Faculty Assignments',
    href: '/administration/faculty-assignments',
    icon: UserCheck,
    description: 'Assign subjects'
  },
  {
    title: 'Email Notifications',
    href: '/administration/email-notifications',
    icon: Mail,
    description: 'Email system'
  },
  {
    title: 'Settings',
    href: '/administration/settings',
    icon: Settings,
    description: 'System config'
  }
];

const facultyNavigationItems = [
  {
    title: 'Dashboard',
    href: '/',
    icon: Home,
    description: 'Overview'
  },
  {
    title: 'Question Bank',
    href: '/question-bank',
    icon: BookOpen,
    description: 'Manage questions'
  },
  {
    title: 'Paper Generator',
    href: '/paper-generator',
    icon: FileText,
    description: 'Create papers'
  },
  {
    title: 'Templates',
    href: '/templates',
    icon: Layout,
    description: 'Paper templates'
  },
  {
    title: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
    description: 'Performance data'
  }
];

const studentNavigationItems = [
  {
    title: 'Dashboard',
    href: '/student/dashboard',
    icon: Home,
    description: 'Student home'
  },
  {
    title: 'Available Papers',
    href: '/student/papers',
    icon: ClipboardList,
    description: 'Take quizzes'
  },
  {
    title: 'My Analytics',
    href: '/student/analytics',
    icon: BarChart3,
    description: 'View progress'
  }
];

interface SidebarNavigationProps {
  className?: string;
}

export function SidebarNavigation({ className }: SidebarNavigationProps) {
  const [location] = useLocation();
  const { user } = useAuth();

  if (!user) return null;

  let navigationItems = facultyNavigationItems;
  
  if (user.role === 'SUPER_ADMIN' || user.role === 'INSTITUTE_ADMIN') {
    navigationItems = adminNavigationItems;
  } else if (user.role === 'STUDENT') {
    navigationItems = studentNavigationItems;
  }

  return (
    <div className={cn('flex flex-col w-64 border-r bg-muted/30', className)}>
      <div className="p-6">
        <div className="flex items-center space-x-2">
          <GraduationCap className="h-8 w-8 text-primary" />
          <div>
            <h2 className="text-lg font-semibold">QPG System</h2>
            <p className="text-xs text-muted-foreground">{user.role}</p>
          </div>
        </div>
      </div>
      
      <Separator />
      
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = location === item.href || 
              (item.href !== '/' && location.startsWith(item.href));
            const Icon = item.icon;
            
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? 'default' : 'ghost'}
                  className={cn(
                    'w-full justify-start gap-3 h-auto p-3',
                    isActive && 'bg-primary text-primary-foreground shadow-sm'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <div className="text-left">
                    <div className="text-sm font-medium">{item.title}</div>
                    <div className="text-xs opacity-70">{item.description}</div>
                  </div>
                </Button>
              </Link>
            );
          })}
        </nav>
      </ScrollArea>
      
      <Separator />
      
      <div className="p-3">
        <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted">
          <User className="h-8 w-8 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SidebarNavigation;