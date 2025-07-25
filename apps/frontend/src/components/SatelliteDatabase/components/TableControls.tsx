import React from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { defaultTableConfig } from '../config/tableConfig';

interface TableControlsProps {
  globalFilter: string;
  onGlobalFilterChange: (value: string) => void;
  showOnlyActive: boolean;
  onShowOnlyActiveChange: (value: boolean) => void;
  onClearFilters: () => void;
  searchPlaceholder?: string;
  showActiveToggle?: boolean;
  className?: string;
}

export const TableControls: React.FC<TableControlsProps> = ({
  globalFilter,
  onGlobalFilterChange,
  showOnlyActive,
  onShowOnlyActiveChange,
  onClearFilters,
  searchPlaceholder = 'Search satellites...',
  showActiveToggle = true,
  className = ''
}) => {
  const SearchIcon = defaultTableConfig.icons.search;
  const FilterIcon = defaultTableConfig.icons.filter;

  return (
    <div className={`flex items-center gap-4 flex-wrap ${className}`}>
      {/* Search Input */}
      <div className="flex-1 min-w-64">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={globalFilter ?? ''}
            onChange={(e) => onGlobalFilterChange(e.target.value)}
            className={defaultTableConfig.styling.controls.searchInput}
            placeholder={searchPlaceholder}
          />
        </div>
      </div>
      
      {/* Active Only Toggle */}
      {showActiveToggle && (
        <div className="flex items-center gap-2">
          <Switch
            checked={showOnlyActive}
            onCheckedChange={onShowOnlyActiveChange}
            id="show-active"
          />
          <label htmlFor="show-active" className="text-sm text-muted-foreground">
            Active only
          </label>
        </div>
      )}
      
      {/* Clear Filters Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={onClearFilters}
        className={defaultTableConfig.styling.controls.filterButton}
      >
        <FilterIcon className="w-4 h-4" />
        Clear
      </Button>
    </div>
  );
}; 