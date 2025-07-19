import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/utils';
import { 
  IconChevronLeft, 
  IconChevronRight, 
  IconHome, 
  IconChartLine, 
  IconSatellite, 
  IconSettings,
  IconActivity,
  IconDatabase
} from '@tabler/icons-react';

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
    icon: IconHome,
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
    title: 'Monitor',
    path: '/monitor',
    icon: IconActivity,
    description: 'System monitoring'
  },
  {
    title: 'Settings',
    path: '/settings',
    icon: IconSettings,
    description: 'Configuration'
  }
];

export const Sidebar: React.FC<SidebarProps> = ({ className }) => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const location = useLocation();

  return (
    <Card className={cn(
      "h-full transition-all duration-300 ease-in-out border-r border-l-0 border-t-0 border-b-0 rounded-none",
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
              onClick={() => setIsCollapsed(!isCollapsed)}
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
        <nav className="flex-1 p-2 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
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