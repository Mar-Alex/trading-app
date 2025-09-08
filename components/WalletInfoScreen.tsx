import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { usePrivy, getUserEmbeddedEthereumWallet } from '@privy-io/expo';
import { Hyperliquid } from 'hyperliquid';
import { Colors } from '../constants/Colors';
import { useDefaultAddress } from '../contexts/DefaultAddressContext';

interface Balance {
  coin: string;
  total: string;
}


export const WalletInfoScreen: React.FC = () => {
  const { user, logout } = usePrivy();
  const { setUsingDefaultAddress, isUsingDefaultAddress } = useDefaultAddress();
  const [balances, setBalances] = useState<Balance[]>([]);

  const handleLogout = () => {
    // Reset default address state
    setUsingDefaultAddress(false);
    // Call Privy logout if user is logged in through Privy
    if (user) {
      logout();
    }
  };
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hyperliquidInstance, setHyperliquidInstance] = useState<Hyperliquid | null>(null);

  // Use mock wallet address for testing
  const mockWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';
  const account = getUserEmbeddedEthereumWallet(user);

  const fetchAccountData = async () => {
    try {
      setLoading(true);
      
      // Initialize Hyperliquid SDK with proper configuration
      const hyperliquid = new Hyperliquid({
        enableWs: false, // Disable WebSocket for now
        testnet: false, // Use mainnet
        walletAddress: mockWalletAddress, // Set the wallet address
        privateKey: 'bcc9b98281a86af082fb4f362d2b8b78639b4f072b9fa1d655c948075143b1e7', // Add this when you have the private key
      });
      
      console.log('Fetching data for wallet:', mockWalletAddress);
      
      // Ensure the SDK is initialized
      await hyperliquid.ensureInitialized();
      console.log('SDK initialized successfully');
      
      // Store the instance for use in other functions
      setHyperliquidInstance(hyperliquid);
      
      // Fetch account data using the correct methods from the README
      let accountInfo: any = null;
      
      try {
        // Get user's perpetuals account summary using the correct method
        console.log('Getting clearinghouse state...');
        const clearinghouseState = await hyperliquid.info.perpetuals.getClearinghouseState(mockWalletAddress);
        console.log('Clearinghouse state received:', clearinghouseState);
        accountInfo = clearinghouseState;
        
        
        // Process balances from clearinghouse state
        //console.log('Full account info structure:', JSON.stringify(accountInfo, null, 2));
        
        if (accountInfo && accountInfo.marginSummary) {
          // Extract balance information from marginSummary
          const balanceData: Balance[] = [];
          
          // Add USDC balance from accountValue
          if (accountInfo.marginSummary.accountValue) {
            balanceData.push({
              coin: 'USDC',
              total: accountInfo.marginSummary.accountValue,
            });
          }
          
          setBalances(balanceData);
          console.log('Balances processed from marginSummary:', balanceData);
        } else if (accountInfo && accountInfo.crossMarginSummary) {
          // Try cross margin summary as fallback
          const balanceData: Balance[] = [];
          
          if (accountInfo.crossMarginSummary.accountValue) {
            balanceData.push({
              coin: 'USDC',
              total: accountInfo.crossMarginSummary.accountValue,
            });
          }
          
          setBalances(balanceData);
          console.log('Balances processed from crossMarginSummary:', balanceData);
        } else {
          console.log('No balance data found in account info, setting empty balances');
          console.log('Available keys in accountInfo:', Object.keys(accountInfo || {}));
          setBalances([]);
        }


        
      } catch (sdkError) {
        console.error('SDK method error:', sdkError);
        throw new Error(`SDK method not available: ${sdkError instanceof Error ? sdkError.message : 'Unknown error'}`);
      }

    } catch (error) {
      console.error('Error fetching account data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert('Error', `Failed to fetch account data: ${errorMessage}`);
      
      // Set empty data on error
      setBalances([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAccountData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAccountData();
  };


  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Colors.ui.highlight} />
        <Text style={styles.loadingText}>Loading account data...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Wallet Info</Text>
        <Text style={styles.address}>
          {isUsingDefaultAddress ? mockWalletAddress : (account?.address || 'No address')}
        </Text>
        <Text style={styles.mockNote}>
          {isUsingDefaultAddress ? '🔧 Using default test address' : '🔐 Connected via Privy'}
        </Text>
      </View>

      {/* Balances Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Balances</Text>
        {balances.length > 0 ? (
          balances.map((balance, index) => (
            <View key={index} style={styles.balanceItem}>
              <Text style={styles.coinName}>{balance.coin}</Text>
              <View style={styles.balanceDetails}>
                <Text style={styles.balanceText}>Total: {parseFloat(balance.total).toFixed(4)}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No balances found</Text>
        )}
      </View>



      {/* Logout Button at the bottom */}
      <View style={styles.logoutSection}>
        <TouchableOpacity style={styles.logoutButtonLarge} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  header: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    color: Colors.text.primary,
  },
  address: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontFamily: 'monospace',
  },
  mockNote: {
    fontSize: 12,
    color: Colors.trading.bid,
    fontStyle: 'italic',
    marginTop: 4,
  },
  section: {
    margin: 16,
    backgroundColor: Colors.background.secondary,
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: Colors.text.primary,
  },
  balanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.separator,
    backgroundColor: Colors.background.tertiary,
    borderRadius: 6,
    marginBottom: 4,
  },
  balanceDetails: {
    alignItems: 'flex-end',
  },
  coinName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  balanceText: {
    fontSize: 14,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.text.tertiary,
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  errorText: {
    textAlign: 'center',
    color: Colors.status.error,
    fontSize: 16,
    marginTop: 50,
  },
  loadingText: {
    textAlign: 'center',
    color: Colors.text.secondary,
    marginTop: 16,
  },
  logoutButton: {
    backgroundColor: Colors.status.error,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  logoutButtonLarge: {
    backgroundColor: Colors.status.error,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 20,
  },
  logoutButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  logoutSection: {
    marginTop: 20,
  },
});
