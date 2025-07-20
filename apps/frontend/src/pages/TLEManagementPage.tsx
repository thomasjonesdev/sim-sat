import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  IconSatellite, 
  IconPlus, 
  IconEdit, 
  IconTrash, 
  IconDownload,
  IconRefresh,
  IconClock,
  IconCheck,
  IconAlertTriangle,
  IconDatabase,
  IconSearch,
  IconFilter,
} from '@tabler/icons-react';
import type { 
  TLEItem, 
  TLEManagementState, 
  TLECreateRequest, 
  TLEUpdateRequest,
  CelestrakCategory,
  TLEValidationResult
} from '@sim-sat/shared';
import { Socket } from 'socket.io-client';

interface TLEManagementPageProps {
  socket: Socket | null;
  isConnected: boolean;
  tleState: TLEManagementState;
  onTleStateChange: (state: TLEManagementState) => void;
}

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
  onTleStateChange
}) => {
  // Component state
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<TLEItem | null>(null);
  const [formData, setFormData] = useState<TLEFormData>(DEFAULT_FORM_DATA);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [showInactiveOnly, setShowInactiveOnly] = useState(false);
  const [celestrakCategories, setCelestrakCategories] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [validationResult, setValidationResult] = useState<TLEValidationResult | null>(null);
  
  // TLE Update functionality from TLEManager
  const [isUpdatingTLEs, setIsUpdatingTLEs] = useState(false);
  const [lastUpdateMessage, setLastUpdateMessage] = useState<string>('');
  const [lastUpdateSuccess, setLastUpdateSuccess] = useState<boolean | null>(null);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    const handleTLEManagementUpdate = (data: { items: TLEItem[]; activeItems: string[] }) => {
      onTleStateChange({
        ...tleState,
        items: data.items,
        activeItems: data.activeItems,
        lastSync: Date.now()
      });
    };

    const handleValidationResult = (data: TLEValidationResult) => {
      setValidationResult(data);
    };

    const handleCelestrakCategories = (data: { categories: CelestrakCategory[] }) => {
      setCelestrakCategories(data.categories);
    };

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
    socket.on('celestrakCategoriesUpdate', handleCelestrakCategories);
    socket.on('tleUpdateStatus', handleTLEUpdateStatus);

    // Request initial data
    socket.emit('getCelestrakCategories');

    return () => {
      socket.off('tleManagementUpdate', handleTLEManagementUpdate);
      socket.off('tleValidationResult', handleValidationResult);
      socket.off('celestrakCategoriesUpdate', handleCelestrakCategories);
      socket.off('tleUpdateStatus', handleTLEUpdateStatus);
    };
  }, [socket, tleState, onTleStateChange]);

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

  const getTLEAge = (epoch: number): number => {
    return Math.floor((Date.now() - epoch) / (24 * 60 * 60 * 1000));
  };

  const getTLEStatus = (epoch: number): 'fresh' | 'warning' | 'old' => {
    const age = getTLEAge(epoch);
    if (age <= 3) return 'fresh';
    if (age <= 7) return 'warning';
    return 'old';
  };

  // Filter and search logic
  const filteredItems = tleState.items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (item.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    const matchesSource = filterSource === 'all' || item.source === filterSource;
    const matchesActiveFilter = !showInactiveOnly || !item.isActive;

    return matchesSearch && matchesCategory && matchesSource && matchesActiveFilter;
  });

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

  const handleDelete = (id: string) => {
    const updatedState = {
      ...tleState,
      items: tleState.items.filter(item => item.id !== id),
      activeItems: tleState.activeItems.filter(activeId => activeId !== id),
      version: tleState.version + 1
    };

    onTleStateChange(updatedState);

    if (socket) {
      socket.emit('deleteTLE', id);
    }
  };

  const handleToggleActive = (id: string) => {
    const item = tleState.items.find(item => item.id === id);
    if (!item) return;

    const newActiveState = !item.isActive;
    const updatedItems = tleState.items.map(item => 
      item.id === id ? { ...item, isActive: newActiveState } : item
    );

    const updatedActiveItems = newActiveState 
      ? [...tleState.activeItems, id]
      : tleState.activeItems.filter(activeId => activeId !== id);

    const updatedState = {
      ...tleState,
      items: updatedItems,
      activeItems: updatedActiveItems,
      version: tleState.version + 1
    };

    onTleStateChange(updatedState);

    if (socket) {
      socket.emit('toggleTLEActive', id, newActiveState);
    }
  };

  const startEdit = (item: TLEItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      tle: item.tle,
      color: item.color,
      category: item.category || '',
      description: item.description || '',
      source: item.source === 'default' ? 'manual' : item.source
    });
    setIsEditing(true);
  };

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
  const existingCategories = [...new Set(tleState.items.map(item => item.category).filter(Boolean))];
  const celestrakCategoryNames = celestrakCategories.map(cat => cat.name || cat);
  const uniqueCategories = [...new Set([...existingCategories, ...celestrakCategoryNames])];
  const uniqueSources = [...new Set(tleState.items.map(item => item.source))];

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
          {/* <Badge variant={isConnected ? "default" : "destructive"} className="font-mono">
            {isConnected ? 'Connected' : 'Disconnected'}
          </Badge> */}
        </div>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <IconFilter className="w-4 h-4" />
            Filters & Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search and filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <IconSearch className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                                <input
                    type="text"
                    placeholder="Search TLEs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-border rounded-md bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Categories</option>
              {uniqueCategories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Sources</option>
              {uniqueSources.map(source => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <Switch
                checked={showInactiveOnly}
                onCheckedChange={setShowInactiveOnly}
              />
              <label className="text-sm text-foreground">Show inactive only</label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 bg-sparkline hover:bg-sparkline/90 text-black"
            >
              <IconPlus className="w-4 h-4" />
              Add TLE
            </Button>
            <Button 
              variant="outline"
              onClick={() => setIsImporting(true)}
              disabled={isImporting}
              className="flex items-center gap-2"
            >
              <IconDownload className={`w-4 h-4 ${isImporting ? 'animate-spin' : ''}`} />
              {isImporting ? 'Loading...' : 'Import from Celestrak'}
            </Button>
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
        </CardContent>
      </Card>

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

      {/* TLE Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <IconSatellite className="w-4 h-4" />
            TLE Items ({filteredItems.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr className="text-left">
                  <th className="p-4 font-medium text-muted-foreground">Status</th>
                  <th className="p-4 font-medium text-muted-foreground">Name</th>
                  <th className="p-4 font-medium text-muted-foreground">Category</th>
                  <th className="p-4 font-medium text-muted-foreground">Age</th>
                  <th className="p-4 font-medium text-muted-foreground">Source</th>
                  <th className="p-4 font-medium text-muted-foreground">Active</th>
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const age = getTLEAge(item.epoch);
                  const status = getTLEStatus(item.epoch);
                  
                  return (
                    <tr key={item.id} className="border-b border-border hover:bg-muted/50">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <Badge 
                            variant="outline" 
                            className={`
                              text-xs font-mono flex items-center gap-1
                              ${status === 'fresh' ? 'border-sparkline text-sparkline' : ''}
                              ${status === 'warning' ? 'border-text-active text-text-active' : ''}
                              ${status === 'old' ? 'border-alternate text-alternate' : ''}
                            `}
                          >
                            {status === 'fresh' && <IconCheck className="w-3 h-3" />}
                            {status === 'warning' && <IconClock className="w-3 h-3" />}
                            {status === 'old' && <IconAlertTriangle className="w-3 h-3" />}
                            {status.toUpperCase()}
                          </Badge>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <div className="font-medium text-foreground">{item.name}</div>
                          {item.description && (
                            <div className="text-xs text-muted-foreground mt-1">{item.description}</div>
                          )}
                          {item.noradId && (
                            <div className="text-xs text-muted-foreground font-mono">ID: {item.noradId}</div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="secondary" className="text-xs">
                          {item.category || 'N/A'}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="text-sm font-mono">
                          {age === 0 ? 'Today' : age === 1 ? '1 day' : `${age} days`}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge 
                          variant={item.isDefault ? "default" : "outline"}
                          className="text-xs"
                        >
                          {item.source}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Switch
                          checked={item.isActive}
                          onCheckedChange={() => handleToggleActive(item.id)}
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEdit(item)}
                            className="h-8 w-8 p-0"
                          >
                            <IconEdit className="w-4 h-4" />
                          </Button>
                          {!item.isDefault && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(item.id)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            >
                              <IconTrash className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {filteredItems.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No TLE items match your current filters
            </div>
          )}
        </CardContent>
      </Card>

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

      {/* Import from Celestrak Modal */}
      {isImporting && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <IconDownload className="w-4 h-4" />
                Import from Celestrak
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {celestrakCategories.length > 0 ? (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Select Category
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
                    {celestrakCategories.map((category, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="justify-start text-sm h-auto py-2 px-3"
                        onClick={() => {
                          // TODO: Implement category import
                          console.log('Import category:', category);
                          setIsImporting(false);
                        }}
                      >
                        {category.name || category}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <IconDownload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Loading available categories...</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setIsImporting(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}; 