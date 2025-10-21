import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Shield, 
  Upload, 
  Search, 
  TrendingUp, 
  User, 
  Menu,
  X,
  CheckCircle2
} from 'lucide-react';

const Layout: React.FC = () => {
  const { account, connectWallet, disconnectWallet, isConnecting, chainId, error, contractService } = useWeb3();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navigation = [
    { name: 'Submit', href: '/submit', icon: Upload },
    { name: 'Queue', href: '/queue', icon: Shield },
    { name: 'Results', href: '/results', icon: Search },
    { name: 'Trending', href: '/trending', icon: TrendingUp },
    { name: 'Account', href: '/account', icon: User },
  ];

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const isCorrectNetwork = chainId === 80002 || chainId === 1337; // Polygon Amoy or Hardhat local

  const getNetworkName = () => {
    if (chainId === 1337) return "Hardhat Local";
    if (chainId === 80002) return "Polygon Amoy";
    return "Wrong Network";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center">
          <div className="mr-4 flex">
            <Link to="/" className="mr-6 flex items-center space-x-2">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              <span className="hidden font-bold sm:inline-block">
                TrustCheck
              </span>
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-2 transition-colors hover:text-primary ${
                      location.pathname === item.href
                        ? 'text-primary'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-1 items-center justify-end space-x-2">
            {/* Network Badge */}
            {account && (
              <>
                <Badge 
                  variant={isCorrectNetwork ? "success" : "destructive"}
                  className="hidden sm:inline-flex"
                >
                  {getNetworkName()}
                </Badge>
                
                {/* Mock Mode Indicator */}
                {contractService?.isMockMode() && (
                  <Badge variant="secondary" className="text-xs">
                    Mock Mode
                  </Badge>
                )}
              </>
            )}

            {/* Wallet Connection */}
            {account ? (
              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="hidden sm:inline-flex">
                  {formatAddress(account)}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={disconnectWallet}
                >
                  Disconnect
                </Button>
              </div>
            ) : (
              <Button
                onClick={connectWallet}
                disabled={isConnecting}
                size="sm"
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </Button>
            )}

            {/* Error display */}
            {error && (
              <Badge variant="destructive" className="text-xs max-w-xs truncate">
                {error}
              </Badge>
            )}

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t">
            <div className="container py-4 space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-colors hover:bg-accent ${
                      location.pathname === item.href
                        ? 'bg-accent text-primary'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="container py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t py-6">
        <div className="container flex flex-col items-center justify-between gap-4 md:flex-row">
          <p className="text-center text-sm text-muted-foreground">
            © 2025 TrustCheck. Decentralized fact-checking on Polygon.
          </p>
          <div className="flex space-x-4">
            <Link
              to="/docs"
              className="text-sm text-muted-foreground hover:text-primary"
            >
              Documentation
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-primary"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
