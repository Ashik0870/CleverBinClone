import { cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { ADMIN_NAV_ITEMS, APP_SHORT_NAME, NAV_ITEMS } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import {
  BarChart,
  Building,
  Database,
  FileText,
  Home,
  LayoutTemplate,
  Settings,
  Users,
} from "lucide-react";

interface SidebarItemProps {
  name: string;
  path: string;
  icon: string;
  active: boolean;
}

const SidebarItem = ({ name, path, icon, active }: SidebarItemProps) => {
  const icons: Record<string, React.ReactNode> = {
    home: <Home className="mr-3 h-6 w-6" />,
    database: <Database className="mr-3 h-6 w-6" />,
    "file-text": <FileText className="mr-3 h-6 w-6" />,
    "layout-template": <LayoutTemplate className="mr-3 h-6 w-6" />,
    "bar-chart": <BarChart className="mr-3 h-6 w-6" />,
    users: <Users className="mr-3 h-6 w-6" />,
    building: <Building className="mr-3 h-6 w-6" />,
    settings: <Settings className="mr-3 h-6 w-6" />,
  };

  return (
    <Link href={path}>
      <span
        className={cn(
          "group flex items-center px-2 py-2 text-sm font-medium rounded-md cursor-pointer",
          active
            ? "bg-neutral-700 text-white"
            : "text-neutral-300 hover:bg-neutral-700 hover:text-white"
        )}
      >
        {icons[icon] || <div className="mr-3 h-6 w-6" />}
        {name}
      </span>
    </Link>
  );
};

export function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const userRoles = user ? [user.role] : [];

  const filteredNavItems = NAV_ITEMS.filter((item) =>
    item.roles.some((role) => userRoles.includes(role))
  );

  const filteredAdminItems = ADMIN_NAV_ITEMS.filter((item) =>
    item.roles.some((role) => userRoles.includes(role))
  );

  return (
    <div className="hidden md:flex md:flex-shrink-0">
      <div className="flex flex-col w-64">
        <div className="flex flex-col h-0 flex-1 bg-neutral-800">
          <div className="flex items-center h-16 flex-shrink-0 px-4 bg-neutral-900">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-8 w-auto text-white"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span className="ml-2 text-white font-semibold text-lg">
              {APP_SHORT_NAME}
            </span>
          </div>
          <div className="flex-1 flex flex-col overflow-y-auto">
            <nav className="flex-1 px-2 py-4 space-y-1">
              {filteredNavItems.map((item) => (
                <SidebarItem
                  key={item.path}
                  name={item.name}
                  path={item.path}
                  icon={item.icon}
                  active={
                    location === item.path ||
                    (item.path !== "/" && location.startsWith(item.path))
                  }
                />
              ))}

              {filteredAdminItems.length > 0 && (
                <>
                  <div className="pt-4 pb-2">
                    <div className="flex items-center">
                      <span className="px-3 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Administration
                      </span>
                    </div>
                  </div>

                  {filteredAdminItems.map((item) => (
                    <SidebarItem
                      key={item.path}
                      name={item.name}
                      path={item.path}
                      icon={item.icon}
                      active={
                        location === item.path ||
                        (item.path !== "/" && location.startsWith(item.path))
                      }
                    />
                  ))}
                </>
              )}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
