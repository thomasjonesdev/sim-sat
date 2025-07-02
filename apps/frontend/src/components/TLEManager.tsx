import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { IconRefresh, IconClock, IconAlertTriangle, IconCheck } from '@tabler/icons-react';

interface TLEAgeData {
  name: string;
  age: number;
  status: 'fresh' | 'warning' | 'old';
}

interface TLEManagerProps {
  socket: any;
}

export const TLEManager: React.FC<TLEManagerProps> = ({ socket }) => {
  const [tleAges, setTleAges] = useState<TLEAgeData[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [lastUpdateMessage, setLastUpdateMessage] = useState<string>('');
  const [lastUpdateSuccess, setLastUpdateSuccess] = useState<boolean | null>(null);

  useEffect(() => {
    if (!socket) return;

    // Listen for TLE age status updates
    const handleTLEAgeStatus = (data: { satellites: TLEAgeData[] }) => {
      setTleAges(data.satellites);
    };

    // Listen for TLE update status
    const handleTLEUpdateStatus = (data: { success: boolean; message: string; updated?: string[] }) => {
      setIsUpdating(false);
      setLastUpdateMessage(data.message);
      setLastUpdateSuccess(data.success);
      
      if (data.success) {
        // Refresh age data after successful update
        setTimeout(() => {
          socket.emit('checkTLEAges');
        }, 1000);
      }
    };

    socket.on('tleAgeStatus', handleTLEAgeStatus);
    socket.on('tleUpdateStatus', handleTLEUpdateStatus);

    // Initial age check
    socket.emit('checkTLEAges');

    return () => {
      socket.off('tleAgeStatus', handleTLEAgeStatus);
      socket.off('tleUpdateStatus', handleTLEUpdateStatus);
    };
  }, [socket]);

  const handleUpdateTLEs = () => {
    if (!socket || isUpdating) return;
    
    setIsUpdating(true);
    setLastUpdateMessage('Updating TLEs from Celestrak...');
    setLastUpdateSuccess(null);
    socket.emit('updateTLEs');
  };

  const handleCheckAges = () => {
    if (!socket) return;
    socket.emit('checkTLEAges');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'fresh': return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'old': return 'bg-red-500/20 text-red-400 border-red-500/50';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'fresh': return <IconCheck className="w-3 h-3" />;
      case 'warning': return <IconClock className="w-3 h-3" />;
      case 'old': return <IconAlertTriangle className="w-3 h-3" />;
      default: return <IconClock className="w-3 h-3" />;
    }
  };

  const getStatusText = (age: number) => {
    if (age === 0) return 'Today';
    if (age === 1) return '1 day old';
    return `${age} days old`;
  };

  const overallStatus = tleAges.length > 0 ? 
    tleAges.some(sat => sat.status === 'old') ? 'old' :
    tleAges.some(sat => sat.status === 'warning') ? 'warning' : 'fresh' : 'fresh';

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-2">
            <IconRefresh className="w-4 h-4" />
            TLE Status
          </span>
          <Badge variant="outline" className={`${getStatusColor(overallStatus)} font-mono text-xs`}>
            {overallStatus.toUpperCase()}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* TLE Age Status */}
        <div className="space-y-2">
          {tleAges.map((satellite) => (
            <div key={satellite.name} className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground font-mono">
                {satellite.name}
              </span>
                             <Badge variant="outline" className={`${getStatusColor(satellite.status)} font-mono flex items-center gap-1`}>
                 {getStatusIcon(satellite.status)}
                 {getStatusText(satellite.age)}
               </Badge>
            </div>
          ))}
        </div>

        {/* Control Buttons */}
        <div className="flex gap-2 pt-2 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCheckAges}
            className="flex-1 font-mono text-xs"
            disabled={isUpdating}
          >
            <IconClock className="w-3 h-3 mr-1" />
            Check Ages
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleUpdateTLEs}
            className="flex-1 font-mono text-xs"
            disabled={isUpdating}
          >
            <IconRefresh className={`w-3 h-3 mr-1 ${isUpdating ? 'animate-spin' : ''}`} />
            {isUpdating ? 'Updating...' : 'Update TLEs'}
          </Button>
        </div>

        {/* Status Message */}
        {lastUpdateMessage && (
          <div className={`text-xs font-mono p-2 rounded border ${
            lastUpdateSuccess === true ? 'bg-green-500/10 text-green-400 border-green-500/30' :
            lastUpdateSuccess === false ? 'bg-red-500/10 text-red-400 border-red-500/30' :
            'bg-blue-500/10 text-blue-400 border-blue-500/30'
          }`}>
            {lastUpdateMessage}
          </div>
        )}

        {/* Info Text */}
        <div className="text-xs text-muted-foreground font-mono pt-2 border-t border-border">
          <div className="mb-1">📡 Auto-updates: Every 24 hours</div>
          <div className="mb-1">🟢 Fresh: &le;3 days</div>
          <div className="mb-1">🟡 Warning: 4-7 days</div>
          <div>🔴 Old: &gt;7 days</div>
        </div>
      </CardContent>
    </Card>
  );
}; 