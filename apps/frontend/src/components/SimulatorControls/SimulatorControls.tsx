import React from 'react';
import { 
  IconPlayerPause, 
  IconPlayerPlay, 
  IconReload, 
  IconClock,
  IconMapPin,
  IconRoute,
  IconEye,
  IconBolt,
  IconTemperature,
  IconAntenna,
  IconChevronDown,

  IconEyeCheck
} from '@tabler/icons-react';
import type { SimulationConfig } from '@sim-sat/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePreferences } from '../../contexts/PreferencesContext';

interface SimulatorControlsProps {
  config: SimulationConfig;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle?: (type: string) => void;
  onReset: () => void;
  onRealTime: () => void;
  failures?: Set<string>;
  compact?: boolean;
}

const SimulatorControlsComponent: React.FC<SimulatorControlsProps> = ({
  config,
  onConfigChange,
  onFailureToggle,
  onReset,
  onRealTime,
  failures,
  compact = false
}) => {
  const { preferences, updatePreference } = usePreferences();
  
  const toggleSimulation = () => {
    onConfigChange({ isRunning: !config.isRunning });
  };

  const toggleFollow = () => {
    const newFollowingState = !preferences.isFollowing;
    updatePreference('isFollowing', newFollowingState);
    onConfigChange({ isFollowing: newFollowingState });
  };

  const togglePaths = () => {
    const newPathsState = !preferences.showPaths;
    updatePreference('showPaths', newPathsState);
    onConfigChange({ showPaths: newPathsState });
  };

  const resetView = () => {
    updatePreference('isFollowing', false);
    onConfigChange({ isFollowing: false });
  };

  const timeScaleOptions = [0.1, 0.5, 1, 2, 5, 10, 20, 50];
  const updateRateOptions = [10, 20, 30, 50, 60, 100];

  if (compact) {
    return (
      <div className="flex items-center space-x-2">
        
        {/* Play/Pause */}
        <Button 
          variant={config.isRunning ? "default" : "secondary"}
          size="sm"
          onClick={toggleSimulation}
          className="font-mono bg-secondary-accent hover:bg-secondary-accent/90 text-black border-secondary-accent"
        >
          {config.isRunning ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />}
        </Button>

        {/* Time Scale Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="outline" 
              size="sm"
              className="font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
            >
              {preferences.timeScale}x <IconChevronDown size={12} className="ml-1" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-32 p-2" align="start">
            <div className="grid gap-1">
              {timeScaleOptions.map((scale) => (
                <button
                  key={scale}
                  onClick={() => {
                    updatePreference('timeScale', scale);
                    onConfigChange({ timeScale: scale });
                  }}
                  className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                    preferences.timeScale === scale ? 'bg-primary/20 text-primary' : 'text-foreground'
                  }`}
                >
                  {scale}x
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Update Rate Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="outline" 
              size="sm"
              className="font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
            >
              {preferences.updateRate}Hz <IconChevronDown size={12} className="ml-1" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-32 p-2" align="start">
            <div className="grid gap-1">
              {updateRateOptions.map((rate) => (
                <button
                  key={rate}
                  onClick={() => {
                    updatePreference('updateRate', rate);
                    onConfigChange({ updateRate: rate });
                  }}
                  className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                    preferences.updateRate === rate ? 'bg-primary/20 text-primary' : 'text-foreground'
                  }`}
                >
                  {rate}Hz
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* View Options Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="outline" 
              size="sm"
              className="font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
            >
              <IconEyeCheck size={14} className="mr-1" /> VIEW <IconChevronDown size={12} className="ml-1" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-2" align="start">
            <div className="grid gap-1">
              <button
                onClick={() => toggleFollow()}
                className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                  preferences.isFollowing ? 'bg-primary/20 text-primary' : 'text-foreground'
                }`}
              >
                <IconMapPin size={12} className="mr-2 inline" />
                {preferences.isFollowing ? 'Following' : 'Follow'}
              </button>
              <button
                onClick={() => togglePaths()}
                className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                  preferences.showPaths ? 'bg-primary/20 text-primary' : 'text-foreground'
                }`}
              >
                <IconRoute size={12} className="mr-2 inline" />
                Orbital Paths
              </button>
              <div className="border-t border-border my-1"></div>
              <div className="px-3 py-2 text-xs font-mono text-muted-foreground">
                Orbits: {preferences.orbitalPathOrbits}
              </div>
              <div className="px-3 py-1 space-y-1">
                <div className="grid grid-cols-3 gap-1">
                  {[1, 2, 3].map((orbits) => (
                    <button
                      key={orbits}
                      onClick={() => {
                        updatePreference('orbitalPathOrbits', orbits);
                        onConfigChange({ orbitalPathOrbits: orbits });
                      }}
                      className={`px-2 py-1 text-xs font-mono rounded transition-colors ${
                        preferences.orbitalPathOrbits === orbits ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {orbits}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => resetView()}
                className="w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors text-foreground"
              >
                <IconEye size={12} className="mr-2 inline" />
                Reset View
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Quick Actions */}
        <Button 
          variant="outline" 
          size="sm"
          onClick={onReset}
          className="font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
        >
          <IconReload size={14} />
        </Button>
        
        <Button 
          variant="outline" 
          size="sm"
          onClick={onRealTime}
          className="font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
        >
          <IconClock size={14} />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
            <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
            SIMULATOR CONTROLS
          </CardTitle>
        </CardHeader>
      </Card>
      
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Simulation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button 
            // variant={config.isRunning ? "default" : "secondary"}
            onClick={toggleSimulation}
            className="w-full justify-start font-mono bg-secondary-accent hover:bg-secondary-accent/90 text-black border-secondary-accent"
          >
            {config.isRunning ? <IconPlayerPause size={16} className="mr-2" /> : <IconPlayerPlay size={16} className="mr-2" />}
            {config.isRunning ? 'PAUSE' : 'PLAY'}
          </Button>
          <Button 
            variant="outline" 
            onClick={onReset}
            className="w-full justify-start font-mono border-text-active text-text-active hover:bg-text-active hover:text-black"
          >
            <IconReload size={16} className="mr-2" />
            RESET
          </Button>
          <Button 
            variant="outline" 
            onClick={onRealTime}
            className="w-full justify-start font-mono border-text-active text-text-active hover:bg-text-active hover:text-black"
          >
            <IconClock size={16} className="mr-2" />
            REAL TIME
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Time Scale
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Slider
            value={[preferences.timeScale]}
            onValueChange={(value: number[]) => {
              updatePreference('timeScale', value[0]);
              onConfigChange({ timeScale: value[0] });
            }}
            max={100}
            min={0.1}
            step={0.1}
            className="w-full"
          />
          <div className="text-right">
            <span className="text-muted-foreground font-mono text-sm">
              {preferences.timeScale.toFixed(1)}x
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Update Rate
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Slider
            value={[preferences.updateRate]}
            onValueChange={(value: number[]) => {
              updatePreference('updateRate', value[0]);
              onConfigChange({ updateRate: value[0] });
            }}
            max={100}
            min={10}
            step={5}
            className="w-full"
          />
          <div className="text-right">
            <span className="text-muted-foreground font-mono text-sm">
              {preferences.updateRate} Hz
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            View
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button 
            variant={preferences.isFollowing ? "default" : "outline"}
            onClick={toggleFollow}
            className="w-full justify-start font-mono"
          >
            <IconMapPin size={16} className="mr-2" />
            {preferences.isFollowing ? 'FOLLOWING' : 'FOLLOW'}
          </Button>
          <Button 
            variant={preferences.showPaths ? "default" : "outline"}
            onClick={togglePaths}
            className="w-full justify-start font-mono"
          >
            <IconRoute size={16} className="mr-2" />
            PATH
          </Button>
          <Button 
            variant="outline" 
            onClick={resetView}
            className="w-full justify-start font-mono border-text-active text-text-active hover:bg-text-active hover:text-black"
          >
            <IconEye size={16} className="mr-2" />
            RESET VIEW
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Orbital Paths
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground font-mono text-sm">Orbits</span>
              <span className="text-foreground font-mono text-sm">{preferences.orbitalPathOrbits}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((orbits) => (
                <Button
                  key={orbits}
                  variant={preferences.orbitalPathOrbits === orbits ? "default" : "outline"}
                  onClick={() => {
                    updatePreference('orbitalPathOrbits', orbits);
                    onConfigChange({ orbitalPathOrbits: orbits });
                  }}
                  className="font-mono text-xs"
                  size="sm"
                >
                  {orbits}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground font-mono text-sm">Resolution</span>
              <span className="text-foreground font-mono text-sm">{preferences.orbitalPathResolution}m</span>
            </div>
            <Slider
              value={[preferences.orbitalPathResolution]}
              onValueChange={(value: number[]) => {
                updatePreference('orbitalPathResolution', value[0]);
                onConfigChange({ orbitalPathResolution: value[0] });
              }}
              max={10}
              min={0.5}
              step={0.5}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Failures
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {onFailureToggle && failures && (
            <>
              <Button 
                variant={failures.has('power') ? "destructive" : "outline"}
                onClick={() => onFailureToggle('power')}
                className="w-full justify-start font-mono"
              >
                <IconBolt size={16} className="mr-2" />
                POWER
              </Button>
              <Button 
                variant={failures.has('thermal') ? "destructive" : "outline"}
                onClick={() => onFailureToggle('thermal')}
                className="w-full justify-start font-mono"
              >
                <IconTemperature size={16} className="mr-2" />
                THERMAL
              </Button>
              <Button 
                variant={failures.has('comm') ? "destructive" : "outline"}
                onClick={() => onFailureToggle('comm')}
                className="w-full justify-start font-mono"
              >
                <IconAntenna size={16} className="mr-2" />
                COMM
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const SimulatorControls = React.memo(SimulatorControlsComponent); 