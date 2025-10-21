import React, { useState, useEffect } from 'react';
import { healthApi } from '../services/health-api';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Server, 
  Database, 
  Wifi, 
  WifiOff, 
  AlertCircle, 
  CheckCircle,
  Clock,
  RefreshCw
} from 'lucide-react';

interface HealthStatus {
  status: string;
  timestamp: string;
  uptime: number;
  environment: string;
}

interface IPFSStatus {
  status: string;
  provider: string;
  gatewayUrl: string;
  timestamp: string;
  pinataConfigured: boolean;
  authenticated: boolean;
}

const ConnectionStatus: React.FC = () => {
  const [backendStatus, setBackendStatus] = useState<HealthStatus | null>(null);
  const [ipfsStatus, setIPFSStatus] = useState<IPFSStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const checkStatus = async () => {
    try {
      setLoading(true);
      
      // Check backend health
      const healthResponse = await healthApi.checkHealth();
      if (healthResponse.success && healthResponse.data) {
        setBackendStatus(healthResponse.data);
      }

      // Check IPFS status
      const ipfsResponse = await healthApi.checkIPFSStatus();
      if (ipfsResponse.success && ipfsResponse.data) {
        setIPFSStatus(ipfsResponse.data);
      }
      
      setLastChecked(new Date());
    } catch (error) {
      console.error('Failed to check status:', error);
      setBackendStatus(null);
      setIPFSStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string | undefined, service: string) => {
    if (loading) return <Clock className="w-4 h-4 text-gray-400 animate-pulse" />;
    
    if (status === 'healthy' || status === 'connected') {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (status === 'unhealthy' || status === 'disconnected') {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    } else {
      return <WifiOff className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string | undefined) => {
    if (loading) {
      return <Badge variant="secondary" className="text-xs">Checking...</Badge>;
    }
    
    if (status === 'healthy' || status === 'connected') {
      return <Badge variant="default" className="text-xs bg-green-100 text-green-800 border-green-300">Connected</Badge>;
    } else if (status === 'unhealthy' || status === 'disconnected') {
      return <Badge variant="destructive" className="text-xs">Offline</Badge>;
    } else {
      return <Badge variant="secondary" className="text-xs">Unknown</Badge>;
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <Card className="w-full max-w-md mx-auto shadow-sm border-gray-200">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            System Status
          </h3>
          <button
            onClick={checkStatus}
            disabled={loading}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors disabled:opacity-50"
            title="Refresh status"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="space-y-3">
          {/* Backend Service */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Server className="w-5 h-5 text-gray-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Backend API</p>
                <p className="text-xs text-gray-500">Core services</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(backendStatus?.status, 'backend')}
              {getStatusBadge(backendStatus?.status)}
            </div>
          </div>

          {/* Database Service */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-gray-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Database</p>
                <p className="text-xs text-gray-500">Data storage</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(backendStatus?.status, 'database')}
              {getStatusBadge(backendStatus?.status)}
            </div>
          </div>

          {/* IPFS Service */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-sm flex items-center justify-center">
                <span className="text-white text-xs font-bold">IP</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">IPFS Storage</p>
                <p className="text-xs text-gray-500">
                  {ipfsStatus?.authenticated ? 'Authenticated' : 'Content storage'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(ipfsStatus?.status, 'ipfs')}
              {getStatusBadge(ipfsStatus?.status)}
            </div>
          </div>
        </div>

        {/* Last updated timestamp */}
        <div className="mt-4 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" />
            Last checked: {formatTime(lastChecked)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default ConnectionStatus;