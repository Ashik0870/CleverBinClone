import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Building2, 
  Settings, 
  UserCheck, 
  Mail,
  BarChart3,
  FileText,
  GraduationCap
} from 'lucide-react';
import { cn } from '@/lib/utils';

const adminNavigationItems = [
  {
    title: 'Users',
    href: '/administration/users',
    icon: Users,
    description: 'Manage system users'
  },
  {
    title: 'Institutes',
    href: '/administration/institutes',
    icon: Building2,
    description: 'Manage educational institutions'
  },
  {
    title: 'Faculty Assignments',
    href: '/administration/faculty-assignments',
    icon: UserCheck,
    description: 'Assign subjects to faculty'
  },
  {
    title: 'Email Notifications',
    href: '/administration/email-notifications',
    icon: Mail,
    description: 'Configure and send emails'
  },
  {
    title: 'Settings',
    href: '/administration/settings',
    icon: Settings,
    description: 'System configuration'
  }
];

const facultyNavigationItems = [
  {
    title: 'Question Bank',
    href: '/question-bank',
    icon: FileText,
    description: 'Manage questions'
  },
  {
    title: 'Paper Generator',
    href: '/paper-generator',
    icon: GraduationCap,
    description: 'Create exam papers'
  },
  {
    title: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
    description: 'View performance data'
  }
];

interface AdminNavigationProps {
  userRole?: string;
  className?: string;
}

export function AdminNavigation({ userRole, className }: AdminNavigationProps) {
  const [location] = useLocation();

  const navigationItems = userRole === 'FACULTY' ? facultyNavigationItems : adminNavigationItems;

  return (
    <nav className={cn('space-y-2', className)}>
      {navigationItems.map((item) => {
        const isActive = location === item.href || location.startsWith(item.href + '/');
        const Icon = item.icon;
        
        return (
          <Link key={item.href} href={item.href}>
            <Button
              variant={isActive ? 'default' : 'ghost'}
              className={cn(
                'w-full justify-start gap-3 h-auto p-3',
                isActive && 'bg-primary text-primary-foreground'
              )}
            >
              <Icon className="h-5 w-5" />
              <div className="text-left">
                <div className="font-medium">{item.title}</div>
                <div className="text-xs opacity-70">{item.description}</div>
              </div>
            </Button>
          </Link>
        );
      })}
    </nav>
  );
}

export default AdminNavigation;