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
  IconAntenna
} from '@tabler/icons-react';
import type { SimulationConfig } from '@sim-sat/shared';

interface SimulatorControlsProps {
  config: SimulationConfig;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle: (type: string) => void;
  onReset: () => void;
  onRealTime: () => void;
  failures: Set<string>;
}

export const SimulatorControls: React.FC<SimulatorControlsProps> = ({
  config,
  onConfigChange,
  onFailureToggle,
  onReset,
  onRealTime,
  failures
}) => {
  const handleTimeScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    onConfigChange({ timeScale: value });
  };

  const handleUpdateRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    onConfigChange({ updateRate: value });
  };

  const toggleSimulation = () => {
    onConfigChange({ isRunning: !config.isRunning });
  };

  const toggleFollow = () => {
    onConfigChange({ isFollowing: !config.isFollowing });
  };

  const togglePaths = () => {
    onConfigChange({ showPaths: !config.showPaths });
  };

  const resetView = () => {
    onConfigChange({ isFollowing: false });
  };

  return (
    <div className="simulator-controls">
      <div className="panel-header">SIMULATOR CONTROLS</div>
      
      <div className="control-section">
        <div className="control-title">Simulation</div>
        <button 
          className={`control-button ${!config.isRunning ? 'active' : ''}`}
          onClick={toggleSimulation}
        >
          {config.isRunning ? <IconPlayerPause size={16} /> : <IconPlayerPlay size={16} />}
          {config.isRunning ? 'PAUSE' : 'PLAY'}
        </button>
        <button className="control-button" onClick={onReset}>
          <IconReload size={16} />
          RESET
        </button>
        <button className="control-button" onClick={onRealTime}>
          <IconClock size={16} />
          REAL TIME
        </button>
      </div>

      <div className="control-section">
        <div className="control-title">Time Scale</div>
        <input 
          type="range" 
          className="control-slider" 
          min="0.1" 
          max="100" 
          step="0.1"
          value={config.timeScale}
          onChange={handleTimeScaleChange}
        />
        <div className="slider-value">
          {config.timeScale.toFixed(1)}x
        </div>
      </div>

      <div className="control-section">
        <div className="control-title">Update Rate</div>
        <input 
          type="range" 
          className="control-slider" 
          min="10" 
          max="100" 
          step="5"
          value={config.updateRate}
          onChange={handleUpdateRateChange}
        />
        <div className="slider-value">
          {config.updateRate} Hz
        </div>
      </div>

      <div className="control-section">
        <div className="control-title">View</div>
        <button 
          className={`control-button ${config.isFollowing ? 'active' : ''}`}
          onClick={toggleFollow}
        >
          <IconMapPin size={16} />
          {config.isFollowing ? 'FOLLOWING' : 'FOLLOW'}
        </button>
        <button 
          className={`control-button ${config.showPaths ? 'active' : ''}`}
          onClick={togglePaths}
        >
          <IconRoute size={16} />
          PATH
        </button>
        <button className="control-button" onClick={resetView}>
          <IconEye size={16} />
          RESET VIEW
        </button>
      </div>

      <div className="control-section">
        <div className="control-title">Failures</div>
        <button 
          className={`control-button ${failures.has('power') ? 'active failure' : ''}`}
          onClick={() => onFailureToggle('power')}
        >
          <IconBolt size={16} />
          POWER
        </button>
        <button 
          className={`control-button ${failures.has('thermal') ? 'active failure' : ''}`}
          onClick={() => onFailureToggle('thermal')}
        >
          <IconTemperature size={16} />
          THERMAL
        </button>
        <button 
          className={`control-button ${failures.has('comm') ? 'active failure' : ''}`}
          onClick={() => onFailureToggle('comm')}
        >
          <IconAntenna size={16} />
          COMM
        </button>
      </div>
    </div>
  );
}; 