import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { 
  RefreshCw, 
  Power, 
  Network,
  AlertTriangle
} from 'lucide-react';

const DevWalletControls: React.FC = () => {
  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const handleSwitchAccount = () => {
    if ((window as any).mockWallet) {
      (window as any).mockWallet.switchAccount();
    }
  };

  const handleSwitchNetwork = () => {
    if ((window as any).mockWallet) {
      // Switch between Polygon Amoy and another network
      const currentChainId = '0x13882'; // Polygon Amoy
      const testChainId = '0x1'; // Ethereum Mainnet
      (window as any).mockWallet.switchNetwork(
        currentChainId === '0x13882' ? testChainId : currentChainId
      );
    }
  };

  const handleDisconnect = () => {
    if ((window as any).mockWallet) {
      (window as any).mockWallet.disconnect();
    }
  };

  return (
    <Card className="mb-4 border-dashed border-orange-300 bg-orange-50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-orange-600" />
          Development Wallet Controls
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleSwitchAccount}
            className="gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Switch Account
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleSwitchNetwork}
            className="gap-1"
          >
            <Network className="w-3 h-3" />
            Switch Network
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDisconnect}
            className="gap-1"
          >
            <Power className="w-3 h-3" />
            Disconnect
          </Button>
        </div>
        <div className="mt-3 text-xs text-muted-foreground">
          <p>• Mock wallet is enabled for development</p>
          <p>• Install MetaMask for production use</p>
          <p>• Open browser console for more debug info</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default DevWalletControls;