// Main Component
export { SatelliteDatabase } from './SatelliteDatabase';

// Custom Hooks
export { useTableState } from './hooks/useTableState';
export { useTableData } from './hooks/useTableData';
export { useTableActions } from './hooks/useTableActions';
export { useTableColumns } from './hooks/useTableColumns';

// Building Block Components
export { TableControls } from './components/TableControls';
export { TableHeader } from './components/TableHeader';
export { TableRow } from './components/TableRow';
export { TablePagination } from './components/TablePagination';
export { EmptyState } from './components/EmptyState';

// Table Cell Components
export {
  SatelliteNameCell,
  CategoryCell,
  CountryCell,
  LaunchDateCell,
  PeriodCell,
  InclinationCell,
  ApogeeCell,
  PerigeeCell,
  LastUpdatedCell
} from './components/TableCells';

// Configuration and Constants
export {
  defaultTableConfig,
  categoryColors,
  defaultColumnSizes,
  getLastUpdatedColor,
  formatLastUpdatedDays
} from './config/tableConfig';

// Types and Interfaces
export type {
  TableConfig,
  CategoryColorConfig,
  ColumnSizeConfig
} from './config/tableConfig';
