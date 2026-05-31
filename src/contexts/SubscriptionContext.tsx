import React, { createContext, useContext, useState, useEffect } from 'react';
import LicenseService from '../services/LicenseService';

interface SubscriptionContextValue {
  isPremium: boolean;
  refreshPremium: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue>({
  isPremium: false,
  refreshPremium: async () => {},
});

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);

  const refreshPremium = async () => {
    const premium = await LicenseService.isPremium();
    setIsPremium(premium);
  };

  useEffect(() => {
    refreshPremium();
  }, []);

  return (
    <SubscriptionContext.Provider value={{ isPremium, refreshPremium }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}
