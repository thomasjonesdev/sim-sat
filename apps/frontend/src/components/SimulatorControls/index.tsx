// Main Component
export { SimulatorControls } from './SimulatorControls';

// Custom Hooks
export { useSimulatorConfig } from './hooks/useSimulatorConfig';
export { useFailureManagement } from './hooks/useFailureManagement';
export { useCompactControls } from './hooks/useCompactControls';

// Building Block Components
export { SimulationControlsCard } from './components/SimulationControlsCard';
export { TimeScaleCard } from './components/TimeScaleCard';
export { UpdateRateCard } from './components/UpdateRateCard';
export { ViewControlsCard } from './components/ViewControlsCard';
export { OrbitalPathsCard } from './components/OrbitalPathsCard';
export { FailuresCard } from './components/FailuresCard';
export { CompactControls } from './components/CompactControls';

// Configuration and Constants
export {
  simulationActionsConfig,
  viewActionsConfig,
  failureDefinitionsConfig,
  timeScaleConfig,
  updateRateConfig,
  orbitalPathResolutionConfig,
  orbitalPathOrbitOptions,
  compactButtonStyles,
  cardStyles,
  buttonVariants
} from './config/simulatorConfig';

// Types and Interfaces
export type { FailureDefinition } from './hooks/useFailureManagement';
export type { ControlOption } from './hooks/useCompactControls';
export type { 
  SimulationAction, 
  ViewAction, 
  SliderConfig 
} from './config/simulatorConfig';
