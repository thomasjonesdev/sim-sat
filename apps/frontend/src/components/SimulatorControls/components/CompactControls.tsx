import React from 'react';
import { 
  IconPlayerPause, 
  IconPlayerPlay, 
  IconReload, 
  IconClock,
  IconMapPin,
  IconRoute,
  IconEye,
  IconEyeCheck,
  IconChevronDown
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCompactControls } from '../hooks/useCompactControls';
import { orbitalPathOrbitOptions, compactButtonStyles } from '../config/simulatorConfig';

interface CompactControlsProps {
  isRunning: boolean;
  timeScale: number;
  updateRate: number;
  isFollowing: boolean;
  showPaths: boolean;
  orbitalPathOrbits: number;
  onToggleSimulation: () => void;
  onTimeScaleChange: (value: number) => void;
  onUpdateRateChange: (value: number) => void;
  onToggleFollow: () => void;
  onTogglePaths: () => void;
  onOrbitalPathOrbitsChange: (value: number) => void;
  onResetView: () => void;
  onReset: () => void;
  onRealTime: () => void;
  className?: string;
}

export const CompactControls: React.FC<CompactControlsProps> = ({
  isRunning,
  timeScale,
  updateRate,
  isFollowing,
  showPaths,
  orbitalPathOrbits,
  onToggleSimulation,
  onTimeScaleChange,
  onUpdateRateChange,
  onToggleFollow,
  onTogglePaths,
  onOrbitalPathOrbitsChange,
  onResetView,
  onReset,
  onRealTime,
  className = ''
}) => {
  const { timeScaleOptions, updateRateOptions, formatTimeScale, formatUpdateRate } = useCompactControls();

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Play/Pause */}
      <Button 
        variant="outline"
        size="sm"
        onClick={onToggleSimulation}
        className={compactButtonStyles.base}
      >
        {isRunning ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />}
      </Button>

      {/* Time Scale Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <Button 
            variant="outline" 
            size="sm"
            className={compactButtonStyles.variant}
          >
            {formatTimeScale(timeScale)} <IconChevronDown size={12} className="ml-1" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-32 p-2" align="start">
          <div className="grid gap-1">
            {timeScaleOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onTimeScaleChange(option.value)}
                className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                  timeScale === option.value ? 'bg-primary/20 text-primary' : 'text-foreground'
                }`}
              >
                {option.label}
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
            className={compactButtonStyles.variant}
          >
            {formatUpdateRate(updateRate)} <IconChevronDown size={12} className="ml-1" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-32 p-2" align="start">
          <div className="grid gap-1">
            {updateRateOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onUpdateRateChange(option.value)}
                className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                  updateRate === option.value ? 'bg-primary/20 text-primary' : 'text-foreground'
                }`}
              >
                {option.label}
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
            className={compactButtonStyles.variant}
          >
            <IconEyeCheck size={14} className="mr-1" /> VIEW <IconChevronDown size={12} className="ml-1" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-2" align="start">
          <div className="grid gap-1">
            <button
              onClick={onToggleFollow}
              className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                isFollowing ? 'bg-primary/20 text-primary' : 'text-foreground'
              }`}
            >
              <IconMapPin size={12} className="mr-2 inline" />
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              onClick={onTogglePaths}
              className={`w-full px-3 py-2 text-xs font-mono text-left rounded hover:bg-muted/50 transition-colors ${
                showPaths ? 'bg-primary/20 text-primary' : 'text-foreground'
              }`}
            >
              <IconRoute size={12} className="mr-2 inline" />
              Orbital Paths
            </button>
            <div className="border-t border-border my-1"></div>
            <div className="px-3 py-2 text-xs font-mono text-muted-foreground">
              Orbits: {orbitalPathOrbits}
            </div>
            <div className="px-3 py-1 space-y-1">
              <div className="grid grid-cols-3 gap-1">
                {orbitalPathOrbitOptions.map((orbits) => (
                  <button
                    key={orbits}
                    onClick={() => onOrbitalPathOrbitsChange(orbits)}
                    className={`px-2 py-1 text-xs font-mono rounded transition-colors ${
                      orbitalPathOrbits === orbits ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {orbits}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={onResetView}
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
        className={compactButtonStyles.variant}
      >
        <IconReload size={14} />
      </Button>
      
      <Button 
        variant="outline" 
        size="sm"
        onClick={onRealTime}
        className={compactButtonStyles.variant}
      >
        <IconClock size={14} />
      </Button>
    </div>
  );
}; 