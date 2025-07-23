import { Button } from '@/components/ui/button';
import { OrbitalPath, SatelliteData } from '@sim-sat/shared';
import React from 'react';
import { Link } from 'react-router-dom';

interface NotFoundPageProps {
  isConnected: boolean;
  satellites: Map<string, SatelliteData>;
  orbitalPaths: OrbitalPath[];
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ( { isConnected, satellites, orbitalPaths } ) => {
  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-50">
        <div className="flex flex-col items-center space-y-8 p-8">
          {/* fancy loading spinner */}
          <div className="spinner-box">
            <div className="solar-system">
              <div className="earth-orbit orbit">
                <div className="planet earth"></div>
                <div className="venus-orbit orbit">
                  <div className="planet venus"></div>
                  <div className="mercury-orbit orbit">
                    <div className="planet mercury"></div>
                    <div className="sun"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-mono font-bold text-primary">
              404 Not Found
            </h1>
            <p className="text-lg text-foreground font-mono">
              {!isConnected ? 'ESTABLISHING CONNECTION...' : "SUCCESSFULLY CONNECTED, YOU'RE LOST"}
            </p>
            <Button variant="outline" className="w-full">
              <Link to="/">
                Back To Dashboard
              </Link>
            </Button>
          </div>
          
          <div className="w-80 h-2 bg-muted rounded-full overflow-hidden border border-border">
            <div 
              className={`h-full bg-primary rounded-full transition-all duration-500 ${
                isConnected ? 'w-full' : 'w-1/4'
              }`}
            />
          </div>
          
          <div className="text-center text-sm font-mono text-muted-foreground">
            <div className="flex items-center justify-center space-x-4">
              <span>{satellites.size} Satellites</span>
              <span>•</span>
              <span>{orbitalPaths.length} Orbital Paths Currently Loaded</span>
            </div>
          </div>
        </div>
      </div>
  );
};