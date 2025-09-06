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
import { Hyperliquid, InfoType } from 'hyperliquid';
import { Colors } from '../constants/Colors';
import ShareButton from './ShareButton';
import SimpleShareButton from './SimpleShareButton';
import ImageShareWithBackground from './ImageShareWithBackground';
import CustomBackgroundShare from './CustomBackgroundShare';
import ReliableImageShare from './ReliableImageShare';
import WorkingImageShare from './WorkingImageShare';

interface UserOrderHistoryEntry {
  order: {
    coin: string;
    side: string;
    limitPx: string;
    sz: string;
    oid: number;
    timestamp: number;
    triggerCondition: string;
    isTrigger: boolean;
    triggerPx: string;
    children: any[];
    isPositionTpsl: boolean;
    reduceOnly: boolean;
    orderType: string;
    origSz: string;
    tif: string;
    cloid: string | null;
  };
  status: 'filled' | 'open' | 'canceled' | 'triggered' | 'rejected' | 'marginCanceled';
  statusTimestamp: number;
}

interface UserFill {
  coin: string;
  px: string;
  sz: string;
  side: string;
  time: number;
  startPosition: string;
  dir: string;
  closedPnl: string;
  hash: string;
  oid: number;
  crossed: boolean;
  fee: string;
  tid: number;
}

interface UserFundingEntry {
  delta: {
    coin: string;
    fundingRate: string;
    szi: string;
    type: 'funding';
    usdc: string;
  };
  hash: string;
  time: number;
}

interface WsUserFunding {
  time: number;
  coin: string;
  usdc: string;
  szi: string;
  fundingRate: string;
}

interface UserFundingEntry {
  delta: {
    coin: string;
    fundingRate: string;
    szi: string;
    type: 'funding';
    usdc: string;
    nSamples?: number;
  };
  hash: string;
  time: number;
}

export const HistoryScreen: React.FC = () => {
  const { user, logout } = usePrivy();
  const [orderHistory, setOrderHistory] = useState<UserOrderHistoryEntry[]>([]);
  const [tradeHistory, setTradeHistory] = useState<UserFill[]>([]);
  const [fundingHistory, setFundingHistory] = useState<UserFundingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'orders' | 'trades' | 'funding'>('orders');
  const [hyperliquidInstance, setHyperliquidInstance] = useState<Hyperliquid | null>(null);

  // Use mock wallet address for testing
  const mockWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';
  const account = getUserEmbeddedEthereumWallet(user);

  const fetchHistoryData = async () => {
    try {
      setLoading(true);
      
      // Initialize Hyperliquid SDK with proper configuration
      const hyperliquid = new Hyperliquid({
        enableWs: false, // Disable WebSocket for now
        testnet: false, // Use mainnet
        walletAddress: mockWalletAddress, // Set the wallet address
        privateKey: 'bcc9b98281a86af082fb4f362d2b8b78639b4f072b9fa1d655c948075143b1e7', // Add this when you have the private key
      });
      
      console.log('Fetching history data for wallet:', mockWalletAddress);
      
      // Ensure the SDK is initialized
      await hyperliquid.ensureInitialized();
      console.log('SDK initialized successfully');
      
      // Store the instance for use in other functions
      setHyperliquidInstance(hyperliquid);
      
      // Fetch order history
      console.log('Getting historical orders...');
      const historicalOrders = await hyperliquid.info.getHistoricalOrders(mockWalletAddress);
      console.log('Historical orders received:', historicalOrders);
      setOrderHistory(historicalOrders);
      
      // Fetch trade history (user fills)
      console.log('Getting user fills...');
      try {
        const userFills = await hyperliquid.info.getUserFills(mockWalletAddress);
        console.log('User fills received:', userFills);
        console.log('User fills type:', typeof userFills);
        console.log('User fills length:', Array.isArray(userFills) ? userFills.length : 'Not an array');
        console.log('User fills structure:', JSON.stringify(userFills, null, 2));
        
        // Check if userFills has a specific structure
        if (userFills && typeof userFills === 'object') {
          if (Array.isArray(userFills)) {
            setTradeHistory(userFills);
          } else if (userFills.fills && Array.isArray(userFills.fills)) {
            // If it's a WsUserFills structure with fills array
            setTradeHistory(userFills.fills);
          } else {
            console.log('User fills has unexpected structure, setting empty array');
            setTradeHistory([]);
          }
        } else {
          setTradeHistory([]);
        }
      } catch (fillsError) {
        console.error('Error fetching user fills:', fillsError);
        setTradeHistory([]);
      }
      
      // Try to get user fills by time to see if it includes more data
      console.log('Getting user fills by time...');
      try {
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000); // 1 week ago
        const userFillsByTime = await hyperliquid.info.getUserFillsByTime(mockWalletAddress, oneWeekAgo, now);
        console.log('User fills by time received:', userFillsByTime);
        console.log('User fills by time structure:', JSON.stringify(userFillsByTime, null, 2));
      } catch (fillsByTimeError) {
        console.error('Error fetching user fills by time:', fillsByTimeError);
      }
      
      // Try to get funding history via REST API first
      console.log('Trying to get funding history via REST API...');
      try {
        // Try different funding-related endpoints using proper InfoType constants
        const fundingEndpoints = [
          { type: InfoType.USER_FUNDING, user: mockWalletAddress },
          { type: InfoType.FUNDING_HISTORY, user: mockWalletAddress },
          { type: InfoType.USER_NON_FUNDING_LEDGER_UPDATES, user: mockWalletAddress }
        ];
        
        for (const endpoint of fundingEndpoints) {
          try {
            console.log(`Trying endpoint: ${endpoint.type}`);
            const fundingResponse = await hyperliquid.info.httpApi.makeRequest(endpoint);
            console.log(`Funding response for ${endpoint.type}:`, fundingResponse);
            console.log(`Funding response type:`, typeof fundingResponse);
            console.log(`Funding response structure:`, JSON.stringify(fundingResponse, null, 2));
            
            if (fundingResponse && Array.isArray(fundingResponse) && fundingResponse.length > 0) {
              console.log(`Found funding data with ${endpoint.type}:`, fundingResponse);
              // Check if the data has the correct structure with delta property
              const validFundingData = fundingResponse.filter((item: any) => 
                item && item.delta && item.delta.coin && item.delta.fundingRate
              );
              if (validFundingData.length > 0) {
                setFundingHistory(validFundingData);
                break;
              }
            } else if (fundingResponse && typeof fundingResponse === 'object' && fundingResponse.fundings) {
              console.log(`Found funding data in fundings property with ${endpoint.type}:`, fundingResponse.fundings);
              const validFundingData = fundingResponse.fundings.filter((item: any) => 
                item && item.delta && item.delta.coin && item.delta.fundingRate
              );
              if (validFundingData.length > 0) {
                setFundingHistory(validFundingData);
                break;
              }
            }
          } catch (endpointError) {
            console.log(`Endpoint ${endpoint.type} failed:`, endpointError);
          }
        }
        
        // If no REST API worked, try WebSocket
        if (fundingHistory.length === 0) {
          console.log('No funding history from REST API, trying WebSocket...');
          await setupWebSocketSubscriptions();
        }
      } catch (fundingError) {
        console.error('Error fetching funding history via REST:', fundingError);
        console.log('Falling back to WebSocket subscription...');
        await setupWebSocketSubscriptions();
      }
      
    } catch (error) {
      console.error('Error fetching history data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert('Error', `Failed to fetch history data: ${errorMessage}`);
      
      // Set empty data on error
      setOrderHistory([]);
      setTradeHistory([]);
      setFundingHistory([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistoryData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchHistoryData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'filled':
        return '#4CAF50';
      case 'canceled':
        return '#F44336';
      case 'open':
        return '#FF9800';
      case 'triggered':
        return '#2196F3';
      case 'rejected':
        return '#9C27B0';
      case 'marginCanceled':
        return '#795548';
      default:
        return '#666';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const setupWebSocketSubscriptions = async () => {
    try {
      // Enable WebSocket for funding data
      const hyperliquidWs = new Hyperliquid({
        enableWs: true,
        testnet: false,
        walletAddress: mockWalletAddress,
        privateKey: 'bcc9b98281a86af082fb4f362d2b8b78639b4f072b9fa1d655c948075143b1e7',
      });
      
      await hyperliquidWs.ensureInitialized();
      await hyperliquidWs.connect();
      
      // Subscribe to user fundings
      hyperliquidWs.subscriptions.subscribeToUserFundings(mockWalletAddress, (data) => {
        console.log('Received funding data:', data);
        if (data.fundings && Array.isArray(data.fundings)) {
          setFundingHistory(data.fundings);
        }
      });
      
      // Subscribe to user fills for real-time trade updates
      hyperliquidWs.subscriptions.subscribeToUserFills(mockWalletAddress, (data) => {
        console.log('Received real-time fills data:', data);
        if (data.fills && Array.isArray(data.fills)) {
          setTradeHistory(prev => [...prev, ...data.fills]);
        }
      });
      
      console.log('WebSocket subscriptions set up for funding and fills');
    } catch (wsError) {
      console.error('Error setting up WebSocket subscriptions:', wsError);
      setFundingHistory([]);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading order history...</Text>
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
        <Text style={styles.title}>History</Text>
        <Text style={styles.address}>{mockWalletAddress}</Text>
        <Text style={styles.mockNote}>📝 Using real Hyperliquid data</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orders' && styles.activeTab]}
          onPress={() => setActiveTab('orders')}
        >
          <Text style={[styles.tabText, activeTab === 'orders' && styles.activeTabText]}>
            Orders
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'trades' && styles.activeTab]}
          onPress={() => setActiveTab('trades')}
        >
          <Text style={[styles.tabText, activeTab === 'trades' && styles.activeTabText]}>
            Trades
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'funding' && styles.activeTab]}
          onPress={() => setActiveTab('funding')}
        >
          <Text style={[styles.tabText, activeTab === 'funding' && styles.activeTabText]}>
            Funding
          </Text>
        </TouchableOpacity>
      </View>

      {/* Orders Tab Content */}
      {activeTab === 'orders' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order History</Text>
          {orderHistory.length > 0 ? (
            orderHistory.map((entry, index) => (
              <View key={index} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.coinName}>{entry.order.coin}</Text>
                  <Text style={[
                    styles.statusIndicator,
                    { color: getStatusColor(entry.status) }
                  ]}>
                    {entry.status.toUpperCase()}
                  </Text>
                </View>
                
                {/* Order Details in Two Columns */}
                <View style={styles.twoColumnContainer}>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Side:</Text>
                    <Text style={[
                      styles.detailValue,
                      { color: entry.order.side === 'B' ? '#4CAF50' : '#F44336' }
                    ]}>
                      {entry.order.side === 'B' ? 'BUY' : 'SELL'}
                    </Text>
                    
                    <Text style={styles.detailLabel}>Size:</Text>
                    <Text style={styles.detailValue}>{parseFloat(entry.order.sz).toFixed(6)}</Text>
                    
                    <Text style={styles.detailLabel}>Original Size:</Text>
                    <Text style={styles.detailValue}>{parseFloat(entry.order.origSz).toFixed(6)}</Text>
                    
                    <Text style={styles.detailLabel}>Limit Price:</Text>
                    <Text style={styles.detailValue}>${parseFloat(entry.order.limitPx).toFixed(2)}</Text>
                    
                    <Text style={styles.detailLabel}>Order ID:</Text>
                    <Text style={styles.detailValue}>{entry.order.oid}</Text>
                  </View>
                  
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Order Type:</Text>
                    <Text style={styles.detailValue}>{entry.order.orderType}</Text>
                    
                    <Text style={styles.detailLabel}>Time in Force:</Text>
                    <Text style={styles.detailValue}>{entry.order.tif}</Text>
                    
                    <Text style={styles.detailLabel}>Reduce Only:</Text>
                    <Text style={styles.detailValue}>{entry.order.reduceOnly ? 'Yes' : 'No'}</Text>
                    
                    <Text style={styles.detailLabel}>Trigger Price:</Text>
                    <Text style={styles.detailValue}>
                      {entry.order.triggerPx ? `$${parseFloat(entry.order.triggerPx).toFixed(2)}` : 'N/A'}
                    </Text>
                    
                    <Text style={styles.detailLabel}>Client Order ID:</Text>
                    <Text style={styles.detailValue}>{entry.order.cloid || 'N/A'}</Text>
                  </View>
                </View>
                
                {/* Timestamps */}
                <View style={styles.timestampSection}>
                  <Text style={styles.detailLabel}>Order Time:</Text>
                  <Text style={styles.detailValue}>{formatTimestamp(entry.order.timestamp)}</Text>
                  
                  <Text style={styles.detailLabel}>Status Time:</Text>
                  <Text style={styles.detailValue}>{formatTimestamp(entry.statusTimestamp)}</Text>
                </View>
                
                {/* Additional Info */}
                {entry.order.isTrigger && (
                  <View style={styles.additionalInfo}>
                    <Text style={styles.detailLabel}>Trigger Condition:</Text>
                    <Text style={styles.detailValue}>{entry.order.triggerCondition}</Text>
                  </View>
                )}
                
                {entry.order.isPositionTpsl && (
                  <View style={styles.additionalInfo}>
                    <Text style={styles.detailLabel}>Position TP/SL:</Text>
                    <Text style={styles.detailValue}>Yes</Text>
                  </View>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No order history found</Text>
          )}
        </View>
      )}

      {/* Trades Tab Content */}
      {activeTab === 'trades' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trade History</Text>
          {tradeHistory.length > 0 ? (
            tradeHistory.map((fill, index) => (
              <View key={index} style={styles.tradeCard}>
                <View style={styles.tradeHeader}>
                  <Text style={styles.coinName}>{fill.coin}</Text>
                  <Text style={[
                    styles.sideIndicator,
                    { color: fill.side === 'B' ? '#4CAF50' : '#F44336' }
                  ]}>
                    {fill.side === 'B' ? 'BUY' : 'SELL'}
                  </Text>
                </View>
                
                {/* Trade Details in Two Columns */}
                <View style={styles.twoColumnContainer}>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Price:</Text>
                    <Text style={styles.detailValue}>${parseFloat(fill.px).toFixed(2)}</Text>
                    
                    <Text style={styles.detailLabel}>Size:</Text>
                    <Text style={styles.detailValue}>{parseFloat(fill.sz).toFixed(6)}</Text>
                    
                    <Text style={styles.detailLabel}>Direction:</Text>
                    <Text style={styles.detailValue}>{fill.dir}</Text>
                    
                    <Text style={styles.detailLabel}>Trade ID:</Text>
                    <Text style={styles.detailValue}>{fill.tid}</Text>
                    
                    <Text style={styles.detailLabel}>Order ID:</Text>
                    <Text style={styles.detailValue}>{fill.oid}</Text>
                  </View>
                  
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Closed PnL:</Text>
                    <Text style={[
                      styles.detailValue,
                      { color: parseFloat(fill.closedPnl) >= 0 ? '#4CAF50' : '#F44336' }
                    ]}>
                      ${parseFloat(fill.closedPnl).toFixed(4)}
                    </Text>
                    
                    <Text style={styles.detailLabel}>Fee:</Text>
                    <Text style={styles.detailValue}>${parseFloat(fill.fee).toFixed(4)}</Text>
                    
                    <Text style={styles.detailLabel}>Start Position:</Text>
                    <Text style={styles.detailValue}>{parseFloat(fill.startPosition).toFixed(6)}</Text>
                    
                    <Text style={styles.detailLabel}>Crossed:</Text>
                    <Text style={styles.detailValue}>{fill.crossed ? 'Yes' : 'No'}</Text>
                    
                    <Text style={styles.detailLabel}>Hash:</Text>
                    <Text style={styles.detailValue} numberOfLines={1} ellipsizeMode="middle">
                      {fill.hash}
                    </Text>
                  </View>
                </View>
                
                {/* Timestamp */}
                <View style={styles.timestampSection}>
                  <Text style={styles.detailLabel}>Time:</Text>
                  <Text style={styles.detailValue}>{formatTimestamp(fill.time)}</Text>
                </View>

                {/* Share Button */}
                <View style={styles.shareButtonContainer}>
                  <WorkingImageShare
                    position={{
                      pair: fill.coin,
                      direction: fill.side === 'B' ? 'BUY' : 'SELL',
                      pnl: parseFloat(fill.closedPnl),
                      price: parseFloat(fill.px),
                      size: parseFloat(fill.sz),
                      timestamp: fill.time,
                    }}
                    style={styles.shareButton}
                    // backgroundImageUri is optional - will use PnL-based images if not provided
                  />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No trade history found</Text>
          )}
        </View>
      )}

      {/* Funding Tab Content */}
      {activeTab === 'funding' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Funding History</Text>
          {fundingHistory.length > 0 ? (
            fundingHistory.map((entry, index) => (
              <View key={index} style={styles.fundingCard}>
                <View style={styles.fundingHeader}>
                  <Text style={styles.coinName}>{entry.delta.coin}</Text>
                  <Text style={[
                    styles.fundingRate,
                    { color: parseFloat(entry.delta.fundingRate) >= 0 ? '#4CAF50' : '#F44336' }
                  ]}>
                    {parseFloat(entry.delta.fundingRate) >= 0 ? '+' : ''}{(parseFloat(entry.delta.fundingRate) * 100).toFixed(4)}%
                  </Text>
                </View>
                
                {/* Funding Details in Two Columns */}
                <View style={styles.twoColumnContainer}>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>USDC Amount:</Text>
                    <Text style={[
                      styles.detailValue,
                      { color: parseFloat(entry.delta.usdc) >= 0 ? '#4CAF50' : '#F44336' }
                    ]}>
                      ${parseFloat(entry.delta.usdc).toFixed(4)}
                    </Text>
                    
                    <Text style={styles.detailLabel}>Position Size:</Text>
                    <Text style={styles.detailValue}>{parseFloat(entry.delta.szi).toFixed(6)}</Text>
                    
                    <Text style={styles.detailLabel}>Type:</Text>
                    <Text style={styles.detailValue}>{entry.delta.type}</Text>
                  </View>
                  
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Funding Rate:</Text>
                    <Text style={[
                      styles.detailValue,
                      { color: parseFloat(entry.delta.fundingRate) >= 0 ? '#4CAF50' : '#F44336' }
                    ]}>
                      {(parseFloat(entry.delta.fundingRate) * 100).toFixed(4)}%
                    </Text>
                    
                    {entry.delta.nSamples && (
                      <>
                        <Text style={styles.detailLabel}>Samples:</Text>
                        <Text style={styles.detailValue}>{entry.delta.nSamples}</Text>
                      </>
                    )}
                  </View>
                </View>
                
                {/* Timestamp */}
                <View style={styles.timestampSection}>
                  <Text style={styles.detailLabel}>Time:</Text>
                  <Text style={styles.detailValue}>{formatTimestamp(entry.time)}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No funding history found</Text>
          )}
        </View>
      )}

      {/* Logout Button at the bottom */}
      <View style={styles.logoutSection}>
        <TouchableOpacity style={styles.logoutButtonLarge} onPress={logout}>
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
    marginBottom: 4,
  },
  mockNote: {
    fontSize: 12,
    color: Colors.trading.ask,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  logoutButton: {
    backgroundColor: Colors.trading.ask,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  logoutButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: Colors.ui.highlight,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text.secondary,
  },
  activeTabText: {
    color: Colors.ui.highlight,
    fontWeight: '600',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: Colors.text.primary,
  },
  orderCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  tradeCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  fundingCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fundingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  coinName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  statusIndicator: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.background.tertiary,
  },
  sideIndicator: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.background.tertiary,
  },
  fundingRate: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.background.tertiary,
  },
  twoColumnContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  column: {
    flex: 1,
    marginRight: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '500',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    color: Colors.text.primary,
    fontWeight: '600',
    marginBottom: 8,
  },
  timestampSection: {
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
    paddingTop: 12,
    marginBottom: 12,
  },
  additionalInfo: {
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
    paddingTop: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.text.secondary,
    fontSize: 16,
    marginTop: 50,
  },
  loadingText: {
    textAlign: 'center',
    color: Colors.text.secondary,
    marginTop: 16,
  },
  logoutButtonLarge: {
    backgroundColor: Colors.trading.ask,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 20,
  },
  logoutSection: {
    marginTop: 20,
  },
  shareButtonContainer: {
    alignItems: 'flex-end',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
  },
  shareButton: {
    backgroundColor: Colors.ui.highlight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
});
