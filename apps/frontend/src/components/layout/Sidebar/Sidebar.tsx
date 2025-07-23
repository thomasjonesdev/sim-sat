import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/utils';
import { 
  IconChevronLeft, 
  IconChevronRight, 
  IconPlanet, 
  IconChartLine, 
  IconSatellite, 
  IconDatabase
} from '@tabler/icons-react';
import { useSidebarCollapsed } from '../../../contexts/PreferencesContext';

interface SidebarItem {
  title: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  description?: string;
}

interface SidebarProps {
  className?: string;
}

const sidebarItems: SidebarItem[] = [
  {
    title: 'Dashboard',
    path: '/',
    icon: IconPlanet,
    description: 'Overview and controls'
  },
  {
    title: 'Telemetry',
    path: '/telemetry',
    icon: IconChartLine,
    description: 'Charts and graphs'
  },
  {
    title: 'TLE Management',
    path: '/tle-management',
    icon: IconDatabase,
    description: 'Manage TLE data'
  },
  {
    title: '3D Viewer',
    path: '/satellites',
    icon: IconSatellite,
    description: '3D satellite model'
  }
];

const SidebarComponent: React.FC<SidebarProps> = ({ className }) => {
  const [isCollapsed, setSidebarCollapsed] = useSidebarCollapsed();
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarCollapsed(!isCollapsed);
  };

  return (
    <Card className={cn(
      "h-full transition-all duration-300 ease-in-out border-r border-l-0 border-t-0 border-b-0 rounded-none bg-main",
      isCollapsed ? "w-16" : "w-64",
      className
    )}>
      <CardContent className="p-0 h-full flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            {!isCollapsed && (
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <IconSatellite size={20} className="text-primary-foreground" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">SimSat</h2>
                  <p className="text-xs text-muted-foreground">Control System</p>
                </div>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="h-8 w-8 hover:bg-accent"
            >
              {isCollapsed ? (
                <IconChevronRight size={16} />
              ) : (
                <IconChevronLeft size={16} />
              )}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center px-6 py-3 text-sm font-medium transition-colors justify-center",
                  isActive 
                    ? "bg-accent/20 shadow-sm" 
                    : " hover:bg-text-active/10 hover:text-text-active"
                )}
              >
                <Icon size={20} className="shrink-0" />
                {!isCollapsed && (
                  <div className="ml-3 flex-1">
                    <div className="font-medium">{item.title}</div>
                    {item.description && (
                      <div className="text-xs opacity-70 mt-0.5">{item.description}</div>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <div className={cn(
            "flex items-center space-x-2 px-2 py-1 rounded-md bg-muted/50",
            isCollapsed && "justify-center"
          )}>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            {!isCollapsed && (
              <span className="text-xs text-muted-foreground font-mono">
                SYSTEM ONLINE
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Memoize component to prevent unnecessary re-renders
export const Sidebar = React.memo(SidebarComponent); 