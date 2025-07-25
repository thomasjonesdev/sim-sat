import React from 'react';
import { flexRender, type HeaderGroup } from '@tanstack/react-table';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { defaultTableConfig } from '../config/tableConfig';

interface TableHeaderProps {
  headerGroups: HeaderGroup<EnhancedTLEItem>[];
  className?: string;
}

export const TableHeader: React.FC<TableHeaderProps> = ({
  headerGroups,
  className = ''
}) => {
  const SortAscIcon = defaultTableConfig.icons.sortAsc;
  const SortDescIcon = defaultTableConfig.icons.sortDesc;
  const SortNoneIcon = defaultTableConfig.icons.sortNone;

  return (
    <div className={`${defaultTableConfig.styling.table.header} ${className}`}>
      {headerGroups.map(headerGroup => (
        <div key={headerGroup.id} className="flex w-full">
          {headerGroup.headers.map(header => (
            <div
              key={header.id}
              className={defaultTableConfig.styling.table.cell.header}
              style={{ minWidth: header.getSize() }}
            >
              {header.isPlaceholder ? null : (
                <div
                  className={`flex items-center gap-2 ${
                    header.column.getCanSort() ? 'cursor-pointer select-none hover:text-foreground' : ''
                  }`}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {header.column.getCanSort() && (
                    <span className="flex flex-col">
                      {header.column.getIsSorted() === 'asc' ? (
                        <SortAscIcon className="w-3 h-3" />
                      ) : header.column.getIsSorted() === 'desc' ? (
                        <SortDescIcon className="w-3 h-3" />
                      ) : (
                        <SortNoneIcon className="w-3 h-3" />
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}; 