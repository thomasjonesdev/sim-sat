import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  IconPlus, 
  IconEdit, 
  IconRefresh,
  IconAlertTriangle,
  IconDatabase,
  IconX,
  IconSatellite,
  IconCalendar,
  IconGlobe
} from '@tabler/icons-react';
import type { 
  TLEItem, 
  TLEManagementState, 
  TLECreateRequest, 
  TLEUpdateRequest,
  TLEValidationResult,
  EnhancedTLEItem,
  SimulationConfig
} from '@sim-sat/shared';
import { Socket } from 'socket.io-client';
import { SatelliteDatabase } from '../../components/SatelliteDatabase/SatelliteDatabase';


interface TLEManagementPageProps {
  socket: Socket | null;
  isConnected: boolean;
  tleState: TLEManagementState;
  hasLoadedFullDatabase: boolean;
  onTleStateChange: (state: TLEManagementState, isFullDatabaseLoad?: boolean) => void;
  onConfigChange?: (config: Partial<SimulationConfig>) => void;
}

// Satellite Details Modal Component
const SatelliteDetailsModal: React.FC<{
  satellite: EnhancedTLEItem | null;
  onClose: () => void;
}> = ({ satellite, onClose }) => {
  if (!satellite) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background border border-border rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <IconSatellite className="w-5 h-5" />
            {satellite.name}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <IconX className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
              <IconDatabase className="w-4 h-4" />
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-muted-foreground">Name:</span>
                <p className="mt-1">{satellite.name}</p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Source:</span>
                <p className="mt-1">
                  <Badge variant={satellite.source === 'celestrak' ? 'default' : 'secondary'}>
                    {satellite.source}
                  </Badge>
                </p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Category:</span>
                <p className="mt-1">{satellite.category || 'N/A'}</p>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Color:</span>
                <p className="mt-1 flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded border"
                    style={{ backgroundColor: satellite.color }}
                  />
                  {satellite.color}
                </p>
              </div>
              {satellite.description && (
                <div className="col-span-2">
                  <span className="font-medium text-muted-foreground">Description:</span>
                  <p className="mt-1">{satellite.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* TLE Data */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
              <IconGlobe className="w-4 h-4" />
              TLE Data
            </h3>
            <div className="bg-muted rounded-md p-4 font-mono text-sm">
              <pre className="whitespace-pre-wrap">{satellite.tle}</pre>
            </div>
          </div>

          {/* Dates */}
          <div>
            <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
              <IconCalendar className="w-4 h-4" />
              Timestamps
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {(satellite as any).createdAt && (
                <div>
                  <span className="font-medium text-muted-foreground">Created:</span>
                  <p className="mt-1">{new Date((satellite as any).createdAt).toLocaleString()}</p>
                </div>
              )}
              {(satellite as any).updatedAt && (
                <div>
                  <span className="font-medium text-muted-foreground">Updated:</span>
                  <p className="mt-1">{new Date((satellite as any).updatedAt).toLocaleString()}</p>
                </div>
              )}
            </div>
          </div>

          {/* Status */}
          <div>
            <h3 className="text-lg font-medium mb-3">Status</h3>
            <div className="flex gap-2">
              <Badge variant={satellite.isActive ? 'default' : 'secondary'}>
                {satellite.isActive ? 'Active' : 'Inactive'}
              </Badge>
              {satellite.isDefault && (
                <Badge variant="outline">Default</Badge>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface TLEFormData {
  name: string;
  tle: string;
  color: string;
  category: string;
  description: string;
  source: 'celestrak' | 'manual';
}

const DEFAULT_FORM_DATA: TLEFormData = {
  name: '',
  tle: '',
  color: '#ffffff',
  category: '',
  description: '',
  source: 'manual'
};

const PREDEFINED_COLORS = [
  '#abfd10', '#a4d4a2', '#b4dde7', '#51393e', '#c5c3c4', 
  '#8fbc8f', '#87ceeb', '#dda0dd', '#f0e68c', '#cd853f'
];

export const TLEManagementPage: React.FC<TLEManagementPageProps> = ({ 
  socket, 
  isConnected,
  tleState,
  hasLoadedFullDatabase,
  onTleStateChange,
  onConfigChange
}) => {
  // Component state
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<TLEItem | null>(null);
  const [formData, setFormData] = useState<TLEFormData>(DEFAULT_FORM_DATA);
  // const [searchTerm] = useState('');
  // const [filterCategory] = useState<string>('all');
  // const [filterSource] = useState<string>('all');  
  // const [showInactiveOnly] = useState(false);
  // const [celestrakCategories, setCelestrakCategories] = useState<any[]>([]);
  const [validationResult, setValidationResult] = useState<TLEValidationResult | null>(null);
  
  // TLE Update functionality from TLEManager
  const [isUpdatingTLEs, setIsUpdatingTLEs] = useState(false);
  const [lastUpdateMessage, setLastUpdateMessage] = useState<string>('');
  const [lastUpdateSuccess, setLastUpdateSuccess] = useState<boolean | null>(null);
  
  // Enhanced satellite database
  const [, setAllSatellites] = useState<EnhancedTLEItem[]>([]);
  const [isLoadingDatabase, setIsLoadingDatabase] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);
  const [satelliteForModal, setSatelliteForModal] = useState<EnhancedTLEItem | null>(null);

  // Database is now loaded at the App level, so we just need to track it here
  useEffect(() => {
    const checkDatabase = async () => {
      try {
        setIsLoadingDatabase(true);
        
        // Database should already be loaded by App.tsx, so just set it for local state
        if (tleState.items.length > 0) {
          // Don't convert - just use the items directly since they're already EnhancedTLEItems
          setAllSatellites(tleState.items);
          console.log(` Using ${tleState.items.length} satellites from app state`);
        } else {
          console.log('⏳ Waiting for database to load from App.tsx...');
        }
        
      } catch (error) {
        console.error(' Failed to load satellite database:', error);
        setDatabaseError(error instanceof Error ? error.message : 'Failed to load satellite database');
      } finally {
        setIsLoadingDatabase(false);
      }
    };

    // Only run this on initial load, not on every state change
    if (!hasLoadedFullDatabase) {
      checkDatabase();
    } else {
      // If database is already loaded, just update the local state without re-processing
      if (tleState.items.length > 0) {
        setAllSatellites(tleState.items);
        setIsLoadingDatabase(false);
      }
    }
  }, [tleState.items.length, hasLoadedFullDatabase]); // Only react to length changes and load status // Remove tleState dependency to avoid loops

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    const handleTLEManagementUpdate = (data: { items: TLEItem[]; activeItems: string[] }) => {
      console.log(` Received TLE Management Update from backend: ${data.items.length} satellites, ${data.activeItems.length} active`);
      console.log(`🔍 Current state has: ${tleState.items.length} satellites, ${tleState.activeItems.length} active`);
      
      // Only accept backend updates if we haven't loaded the full database yet
      // This prevents the backend from overriding our full database with a smaller set
      if (!hasLoadedFullDatabase) {
        console.log('📥 Accepting backend TLE update (database not loaded yet)');
        onTleStateChange({
          ...tleState,
          items: data.items,
          activeItems: data.activeItems,
          lastSync: Date.now()
        });
      } else {
        console.log('🚫 Ignoring backend TLE update (full database already loaded)');
      }
    };

    const handleValidationResult = (data: TLEValidationResult) => {
      setValidationResult(data);
    };

    // const handleCelestrakCategories = (data: { categories: CelestrakCategory[] }) => {
    //   setCelestrakCategories(data.categories);
    // };

    // Listen for TLE update status (from main page TLE update functionality)
    const handleTLEUpdateStatus = (data: { success: boolean; message: string; updated?: string[] }) => {
      setIsUpdatingTLEs(false);
      setLastUpdateMessage(data.message);
      setLastUpdateSuccess(data.success);
      
      if (data.success) {
        // Refresh TLE data after successful update
        setTimeout(() => {
          socket.emit('getCelestrakCategories');
        }, 1000);
      }
    };

    socket.on('tleManagementUpdate', handleTLEManagementUpdate);
    socket.on('tleValidationResult', handleValidationResult);
    // socket.on('celestrakCategoriesUpdate', handleCelestrakCategories);
    socket.on('tleUpdateStatus', handleTLEUpdateStatus);

    // Request initial data
    socket.emit('getCelestrakCategories');

    return () => {
      socket.off('tleManagementUpdate', handleTLEManagementUpdate);
      socket.off('tleValidationResult', handleValidationResult);
      // socket.off('celestrakCategoriesUpdate', handleCelestrakCategories);
      socket.off('tleUpdateStatus', handleTLEUpdateStatus);
    };
  }, [socket, tleState, onTleStateChange, hasLoadedFullDatabase]); // Add hasLoadedFullDatabase to deps

  // Sync active TLEs with backend when state changes
  useEffect(() => {
    if (socket && isConnected) {
      socket.emit('syncActiveTLEs', tleState.activeItems);
    }
  }, [socket, isConnected, tleState.activeItems]);

  // Helper functions
  const generateId = (name: string): string => {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  };

  const extractEpochFromTLE = (tle: string): number => {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      if (!line1) return 0;

      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));

      const fullYear = year < 57 ? 2000 + year : 1900 + year;
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return epochDate.getTime();
    } catch {
      return 0;
    }
  };

  // const getTLEAge = (epoch: number): number => {
  //   return Math.floor((Date.now() - epoch) / (24 * 60 * 60 * 1000));
  // };

  // const getTLEStatus = (epoch: number): 'fresh' | 'warning' | 'old' => {
  //   const age = getTLEAge(epoch);
  //   if (age <= 3) return 'fresh';
  //   if (age <= 7) return 'warning';
  //   return 'old';
  // };

  // Filter and search logic
  // const filteredItems = tleState.items.filter(item => {
  //   const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //                        (item.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    
  //   const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
  //   const matchesSource = filterSource === 'all' || item.source === filterSource;
  //   const matchesActiveFilter = !showInactiveOnly || !item.isActive;

  //   return matchesSearch && matchesCategory && matchesSource && matchesActiveFilter;
  // });

  // CRUD operations
  const handleCreate = () => {
    if (!formData.name || !formData.tle) return;

    const newItem: TLEItem = {
      id: generateId(formData.name),
      name: formData.name,
      tle: formData.tle,
      color: formData.color || PREDEFINED_COLORS[Math.floor(Math.random() * PREDEFINED_COLORS.length)],
      epoch: extractEpochFromTLE(formData.tle),
      isActive: false,
      isDefault: false,
      lastUpdated: Date.now(),
      source: formData.source,
      category: formData.category,
      description: formData.description
    };

    const updatedState = {
      ...tleState,
      items: [...tleState.items, newItem],
      version: tleState.version + 1
    };

    onTleStateChange(updatedState);
    
    if (socket) {
      const createRequest: TLECreateRequest = {
        name: formData.name,
        tle: formData.tle,
        color: formData.color,
        category: formData.category,
        description: formData.description,
        source: formData.source
      };
      socket.emit('createTLE', createRequest);
    }

    setFormData(DEFAULT_FORM_DATA);
    setIsEditing(false);
  };

  const handleUpdate = () => {
    if (!editingItem || !formData.name || !formData.tle) return;

    const updatedItem: TLEItem = {
      ...editingItem,
      name: formData.name,
      tle: formData.tle,
      color: formData.color,
      category: formData.category,
      description: formData.description,
      epoch: extractEpochFromTLE(formData.tle),
      lastUpdated: Date.now()
    };

    const updatedState = {
      ...tleState,
      items: tleState.items.map(item => item.id === editingItem.id ? updatedItem : item),
      version: tleState.version + 1
    };

    onTleStateChange(updatedState);

    if (socket) {
      const updateRequest: TLEUpdateRequest = {
        id: editingItem.id,
        name: formData.name,
        tle: formData.tle,
        color: formData.color,
        category: formData.category,
        description: formData.description
      };
      socket.emit('updateTLE', updateRequest);
    }

    setFormData(DEFAULT_FORM_DATA);
    setIsEditing(false);
    setEditingItem(null);
  };

  // const handleDelete = (id: string) => {
  //   const updatedState = {
  //     ...tleState,
  //     items: tleState.items.filter(item => item.id !== id),
  //     activeItems: tleState.activeItems.filter(activeId => activeId !== id),
  //     version: tleState.version + 1
  //   };

  //   onTleStateChange(updatedState);

  //   if (socket) {
  //     socket.emit('deleteTLE', id);
  //   }
  // };

  // const handleToggleActive = (id: string) => {
  //   const item = tleState.items.find(item => item.id === id);
  //   if (!item) return;

  //   const newActiveState = !item.isActive;
  //   const updatedItems = tleState.items.map(item => 
  //     item.id === id ? { ...item, isActive: newActiveState } : item
  //   );

  //   const updatedActiveItems = newActiveState 
  //     ? [...tleState.activeItems, id]
  //     : tleState.activeItems.filter(activeId => activeId !== id);

  //   const updatedState = {
  //     ...tleState,
  //     items: updatedItems,
  //     activeItems: updatedActiveItems,
  //     version: tleState.version + 1
  //   };

  //   onTleStateChange(updatedState);

  //   if (socket) {
  //     socket.emit('toggleTLEActive', id, newActiveState);
  //   }
  // };

  const handleSelectSatellite = (satellite: EnhancedTLEItem) => {
    setSatelliteForModal(satellite);
  };

  // const startEdit = (item: TLEItem) => {
  //   setEditingItem(item);
  //   setFormData({
  //     name: item.name,
  //     tle: item.tle,
  //     color: item.color,
  //     category: item.category || '',
  //     description: item.description || '',
  //     source: item.source === 'default' ? 'manual' : item.source
  //   });
  //   setIsEditing(true);
  // };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditingItem(null);
    setFormData(DEFAULT_FORM_DATA);
    setValidationResult(null);
  };

  const validateTLE = () => {
    if (socket && formData.tle.trim()) {
      socket.emit('validateTLE', formData.tle);
    }
  };

  // TLE Update functionality (from main page TLEManager)
  const handleUpdateTLEs = () => {
    if (!socket || isUpdatingTLEs) return;
    
    setIsUpdatingTLEs(true);
    setLastUpdateMessage('Updating TLEs from Celestrak...');
    setLastUpdateSuccess(null);
    socket.emit('updateTLEs');
  };

  // Get unique categories and sources for filters
  // const existingCategories = [...new Set(tleState.items.map(item => item.category).filter(Boolean))];
  // const celestrakCategoryNames = celestrakCategories.map(cat => cat.name || cat);
  // const uniqueCategories = [...new Set([...existingCategories, ...celestrakCategoryNames])];
  // const uniqueSources = [...new Set(tleState.items.map(item => item.source))];

  const activeCount = tleState.items.filter(item => item.isActive).length;
  const totalCount = tleState.items.length;

  return (
    <div className="h-full overflow-y-auto bg-background p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <IconDatabase className="w-6 h-6" />
            TLE Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage satellite Two-Line Element sets for orbital calculations
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {activeCount}/{totalCount} Active
          </Badge>
          <Badge variant="outline" className="font-mono text-xs bg-blue-500/10 text-blue-400">
            {totalCount.toLocaleString()} satellites
          </Badge>
          <Button 
              variant="outline"
              disabled={!socket || !isConnected || isUpdatingTLEs}
              onClick={handleUpdateTLEs}
              className="flex items-center gap-2 border-sparkline text-sparkline hover:bg-sparkline hover:text-black"
            >
              <IconRefresh className={`w-4 h-4 ${isUpdatingTLEs ? 'animate-spin' : ''}`} />
              {isUpdatingTLEs ? 'Updating...' : 'Update All'}
            </Button>
        </div>
      </div>

      {/* TLE Update Status */}
      {lastUpdateMessage && (
        <Card>
          <CardContent className="p-4">
            <div className={`text-sm font-mono p-3 rounded border ${
              lastUpdateSuccess === true ? 'bg-sparkline/10 text-sparkline border-sparkline/30' :
              lastUpdateSuccess === false ? 'bg-alternate/10 text-alternate border-alternate/30' :
              'bg-text-active/10 text-text-active border-text-active/30'
            }`}>
              {lastUpdateMessage}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Satellite Management */}
      {databaseError ? (
        <Card>
          <CardContent className="p-8 text-center">
            <IconAlertTriangle className="w-8 h-8 mx-auto mb-4 text-red-500" />
            <p className="text-red-500 mb-4">Failed to load satellite database</p>
            <p className="text-muted-foreground text-sm mb-4">{databaseError}</p>
            <div className="bg-muted p-4 rounded-md text-left">
              <p className="text-sm font-mono">To fix this issue, run:</p>
              <code className="text-sparkline">pnpm run build:data</code>
            </div>
          </CardContent>
        </Card>
      ) : isLoadingDatabase ? (
        <Card>
          <CardContent className="p-8 text-center">
            <IconRefresh className="w-8 h-8 mx-auto mb-4 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">Loading satellite database...</p>
          </CardContent>
        </Card>
      ) : (
        <SatelliteDatabase
          satellites={tleState.items}
          activeSatellites={new Set(tleState.activeItems)}
          onToggleActive={(id: string, active: boolean) => {
            console.log(` Toggle active state for ${id}: ${active}`);
            console.log(`📊 Current state before toggle: ${tleState.items.length} satellites, ${tleState.activeItems.length} active`);
            
            // Handle active state toggle with more robust state management
            const item = tleState.items.find(item => item.id === id);
            if (!item) {
              console.error(` Item not found: ${id}`);
              return;
            }

            // Create atomic state update
            const updatedItems = tleState.items.map(item => 
              item.id === id ? { ...item, isActive: active } : item
            );

            const updatedActiveItems = active 
              ? [...new Set([...tleState.activeItems, id])] // Use Set to avoid duplicates
              : tleState.activeItems.filter(activeId => activeId !== id);

            const updatedState = {
              ...tleState,
              items: updatedItems,
              activeItems: updatedActiveItems,
              version: tleState.version + 1
            };

            console.log(`📊 New state after toggle: ${updatedState.items.length} satellites, ${updatedState.activeItems.length} active`);
            console.log(` Calling onTleStateChange with ${updatedState.items.length} satellites...`);
            
            // Update state first
            onTleStateChange(updatedState);

            // Then sync with backend
            if (socket && isConnected) {
              console.log(`🚀 Emitting toggleTLEActive for ${id}: ${active}`);
              socket.emit('toggleTLEActive', id, active);
            } else {
              console.warn(`Socket not available for toggle: socket=${!!socket}, connected=${isConnected}`);
            }
          }}
          onSelectSatellite={handleSelectSatellite}
          selectedSatelliteId={satelliteForModal?.id}
          onFollowSatellite={(satelliteName: string) => {
            onConfigChange?.({ selectedSatellite: satelliteName, isFollowing: true });
          }}
          onShowDetails={(satellite: EnhancedTLEItem) => {
            setSatelliteForModal(satellite);
          }}
        />
      )}

      {/* Add/Edit Form Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                {editingItem ? <IconEdit className="w-4 h-4" /> : <IconPlus className="w-4 h-4" />}
                {editingItem ? 'Edit TLE' : 'Add New TLE'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Satellite name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="e.g., stations, weather, starlink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  TLE Data *
                </label>
                <textarea
                  value={formData.tle}
                  onChange={(e) => setFormData({ ...formData, tle: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                  rows={4}
                  placeholder={`SATELLITE NAME
1 25544U 98067A   25178.70653524  .00007302  00000-0  13451-3 0  9994
2 25544  51.6350 254.9416 0002220 300.1430  59.9339 15.50274787516792`}
                />
                <div className="flex items-center gap-2 mt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={validateTLE}
                    disabled={!formData.tle.trim()}
                    className="text-xs"
                  >
                    Validate TLE
                  </Button>
                  {validationResult && (
                    <Badge 
                      variant={validationResult.isValid ? "default" : "destructive"}
                      className="text-xs"
                    >
                      {validationResult.isValid ? 'Valid' : 'Invalid'}
                    </Badge>
                  )}
                </div>
                {validationResult && !validationResult.isValid && (
                  <div className="mt-2 text-sm text-destructive">
                    {validationResult.errors.join(', ')}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-12 h-8 border border-border rounded cursor-pointer"
                    />
                    <div className="flex gap-1">
                      {PREDEFINED_COLORS.slice(0, 5).map(color => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setFormData({ ...formData, color })}
                          className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Source
                  </label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value as 'celestrak' | 'manual' })}
                    className="w-full px-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="manual">Manual Entry</option>
                    <option value="celestrak">Celestrak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Brief description of the satellite"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <Button variant="outline" onClick={cancelEdit}>
                  Cancel
                </Button>
                <Button 
                  onClick={editingItem ? handleUpdate : handleCreate}
                  disabled={!formData.name || !formData.tle || (validationResult ? !validationResult.isValid : false)}
                  className="bg-sparkline hover:bg-sparkline/90 text-black disabled:bg-muted disabled:text-muted-foreground hover:cursor-pointer"
                >
                  {editingItem ? 'Update' : 'Create'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

             {/* Satellite Details Modal */}
       {satelliteForModal && (
         <SatelliteDetailsModal
           satellite={satelliteForModal}
           onClose={() => setSatelliteForModal(null)}
         />
       )}

    </div>
  );
}; 