import React, { createContext, useContext, useState, ReactNode } from 'react';

interface DefaultAddressContextType {
  isUsingDefaultAddress: boolean;
  defaultWalletAddress: string;
  defaultPrivateKey: string;
  setUsingDefaultAddress: (using: boolean) => void;
}

const DefaultAddressContext = createContext<DefaultAddressContextType | undefined>(undefined);

export const useDefaultAddress = () => {
  const context = useContext(DefaultAddressContext);
  if (context === undefined) {
    throw new Error('useDefaultAddress must be used within a DefaultAddressProvider');
  }
  return context;
};

interface DefaultAddressProviderProps {
  children: ReactNode;
}

export const DefaultAddressProvider: React.FC<DefaultAddressProviderProps> = ({ children }) => {
  const [isUsingDefaultAddress, setIsUsingDefaultAddress] = useState(false);
  
  // Default wallet credentials (hardcoded for testing)
  const defaultWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';
  const defaultPrivateKey = 'bcc9b98281a86af082fb4f362d2b8b78639b4f072b9fa1d655c948075143b1e7';

  const setUsingDefaultAddress = (using: boolean) => {
    console.log('DefaultAddressContext: setUsingDefaultAddress called with:', using);
    setIsUsingDefaultAddress(using);
  };

  const value: DefaultAddressContextType = {
    isUsingDefaultAddress,
    defaultWalletAddress,
    defaultPrivateKey,
    setUsingDefaultAddress,
  };

  return (
    <DefaultAddressContext.Provider value={value}>
      {children}
    </DefaultAddressContext.Provider>
  );
};
