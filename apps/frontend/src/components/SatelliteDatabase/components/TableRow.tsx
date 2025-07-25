import React, { useCallback } from 'react';
import { flexRender, type Row } from '@tanstack/react-table';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { defaultTableConfig } from '../config/tableConfig';

interface TableRowProps {
  row: Row<EnhancedTLEItem>;
  selectedSatelliteId?: string;
  activeSatellites: Set<string>;
  onToggleActive: (id: string, active: boolean) => void;
  onSelectSatellite?: (satellite: EnhancedTLEItem) => void;
  onFollowSatellite?: (satelliteName: string) => void;
  onShowDetails?: (satellite: EnhancedTLEItem) => void;
  className?: string;
}

export const TableRow: React.FC<TableRowProps> = React.memo(({
  row,
  selectedSatelliteId,
  activeSatellites,
  onToggleActive,
  onSelectSatellite,
  onFollowSatellite,
  onShowDetails,
  className = ''
}) => {
  const EyeIcon = defaultTableConfig.icons.eye;
  const EyeOffIcon = defaultTableConfig.icons.eyeOff;
  const FocusIcon = defaultTableConfig.icons.focus;
  const SatelliteIcon = defaultTableConfig.icons.satellite;

  const isSelected = selectedSatelliteId === row.original.id;
  const isActive = activeSatellites.has(row.original.id);

  const handleToggle = useCallback((checked: boolean) => {
    onToggleActive(row.original.id, checked);
  }, [row.original.id, onToggleActive]);

  const handleSelect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectSatellite?.(row.original);
  }, [row.original, onSelectSatellite]);

  const handleFollow = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onFollowSatellite?.(row.original.name);
  }, [row.original.name, onFollowSatellite]);

  const handleShowDetails = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onShowDetails?.(row.original);
  }, [row.original, onShowDetails]);

  const rowClassName = `${defaultTableConfig.styling.table.row.base} ${
    isSelected ? defaultTableConfig.styling.table.row.selected : ''
  } ${className}`;

  return (
    <div className={rowClassName}>
      {row.getVisibleCells().map((cell) => {
        // Handle active toggle column
        if (cell.column.id === 'active') {
          return (
            <div
              key={cell.id}
              className={defaultTableConfig.styling.table.cell.base}
              style={{ minWidth: cell.column.getSize() }}
            >
              <div className="flex items-center justify-center">
                <Switch
                  checked={isActive}
                  onCheckedChange={handleToggle}
                />
              </div>
            </div>
          );
        }
        
        // Handle actions column
        if (cell.column.id === 'actions') {
          return (
            <div
              key={cell.id}
              className={defaultTableConfig.styling.table.cell.base}
              style={{ minWidth: cell.column.getSize() }}
            >
              <div className="flex items-center justify-center gap-1">
                {/* Follow button - only show if satellite is active */}
                {isActive && onFollowSatellite && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleFollow}
                    className="p-1 h-8 w-8"
                    title="Follow this satellite"
                  >
                    <FocusIcon className="w-4 h-4" />
                  </Button>
                )}
                
                {/* Details button */}
                {onShowDetails && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleShowDetails}
                    className={`p-1 h-8 w-8 ${isSelected ? 'bg-primary/20' : ''}`}
                    title="View satellite details"
                  >
                    {isSelected ? (
                      <EyeIcon className="w-4 h-4" />
                    ) : (
                      <EyeOffIcon className="w-4 h-4" />
                    )}
                  </Button>
                )}
                
                {/* Select button */}
                {onSelectSatellite && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSelect}
                    className="p-1 h-8 w-8"
                    title="Select satellite"
                  >
                    <SatelliteIcon className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        }

        // Regular cell
        return (
          <div
            key={cell.id}
            className={defaultTableConfig.styling.table.cell.base}
            style={{ minWidth: cell.column.getSize() }}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </div>
        );
      })}
    </div>
  );
}); 