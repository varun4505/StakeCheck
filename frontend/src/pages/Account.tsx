import React from 'react';
import { useWeb3 } from '../contexts/Web3Context';

const Account: React.FC = () => {
  const { account } = useWeb3();

  return (
    <div>
      <h1 className="text-3xl font-bold">My Account</h1>
      <p className="text-muted-foreground mt-2">
        Manage your profile, reputation, and fact-checker status
      </p>
      {account && (
        <p className="mt-4">Connected: {account}</p>
      )}
      {/* TODO: Implement account management */}
    </div>
  );
};

export default Account;
