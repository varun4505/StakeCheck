// Mock wallet for development and testing purposes
export class MockWallet {
  private accounts: string[] = [
    '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // Hardhat account #0 (has deployed contracts)
    '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // Hardhat account #1
  ];
  
  private chainId: string = '0x539'; // 1337 in hex (Hardhat local network)
  private listeners: { [event: string]: Function[] } = {};
  
  // Mock MetaMask properties
  public isMetaMask: boolean = true;
  public networkVersion: string = '1337';

  constructor() {
    // Simulate window.ethereum
    if (typeof window !== 'undefined' && !window.ethereum) {
      (window as any).ethereum = this;
    }
  }

  async request({ method, params }: { method: string; params?: any[] }): Promise<any> {
    console.log('Mock Wallet Request:', method, params);
    
    switch (method) {
      case 'eth_requestAccounts':
      case 'eth_accounts':
        // Simulate user approving connection
        await this.simulateDelay(1000);
        return this.accounts;
        
      case 'eth_chainId':
        return this.chainId;
        
      case 'wallet_switchEthereumChain':
        const targetChainId = params?.[0]?.chainId;
        if (targetChainId) {
          this.chainId = targetChainId;
          this.networkVersion = parseInt(targetChainId, 16).toString();
          this.emit('chainChanged', targetChainId);
        }
        return null;
        
      case 'wallet_addEthereumChain':
        // Simulate adding network
        await this.simulateDelay(500);
        const chainConfig = params?.[0];
        if (chainConfig) {
          this.chainId = chainConfig.chainId;
          this.networkVersion = parseInt(chainConfig.chainId, 16).toString();
          this.emit('chainChanged', chainConfig.chainId);
        }
        return null;
        
      case 'personal_sign':
        // Simulate signing
        await this.simulateDelay(1000);
        return '0x' + Array(130).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
        
      case 'eth_sendTransaction':
        // Simulate transaction
        await this.simulateDelay(2000);
        return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
        
      default:
        throw new Error(`Mock wallet doesn't support method: ${method}`);
    }
  }

  // Legacy enable method for older dApps
  async enable(): Promise<string[]> {
    return this.request({ method: 'eth_requestAccounts' });
  }

  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  removeListener(event: string, callback: Function) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  emit(event: string, ...args: any[]) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(...args));
    }
  }

  // Simulate network delays
  private async simulateDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Mock methods to simulate wallet behavior
  simulateAccountChange(newAccount?: string) {
    if (newAccount) {
      this.accounts = [newAccount];
    } else {
      // Switch to second account
      this.accounts = [this.accounts[1] || this.accounts[0]];
    }
    this.emit('accountsChanged', this.accounts);
  }

  simulateNetworkChange(chainId: string) {
    this.chainId = chainId;
    this.networkVersion = parseInt(chainId, 16).toString();
    this.emit('chainChanged', chainId);
  }

  simulateDisconnect() {
    this.accounts = [];
    this.emit('accountsChanged', []);
  }
}

// Create mock wallet instance for development
export const mockWallet = new MockWallet();

// Enable mock wallet in development
export const enableMockWallet = () => {
  if (process.env.NODE_ENV === 'development') {
    console.log('🦊 Mock wallet enabled for development');
    console.log('Available accounts:', mockWallet['accounts']);
    console.log('Chain ID:', mockWallet['chainId']);
    
    // Add mock wallet controls to window for debugging
    (window as any).mockWallet = {
      switchAccount: () => mockWallet.simulateAccountChange(),
      switchNetwork: (chainId: string) => mockWallet.simulateNetworkChange(chainId),
      disconnect: () => mockWallet.simulateDisconnect(),
    };
  }
};