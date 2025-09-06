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
  Modal,
  TextInput,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { usePrivy, getUserEmbeddedEthereumWallet } from '@privy-io/expo';
import { Hyperliquid } from 'hyperliquid';
import { Colors } from '../constants/Colors';

interface Balance {
  coin: string;
  total: string;
}

interface Position {
  coin: string;
  size: string;
  entryPx: string;
  unrealizedPnl: string;
  side: 'long' | 'short';
  // Additional fields from API
  liquidationPx?: string;
  marginUsed?: string;
  maxLeverage?: string;
  positionValue?: string;
  returnOnEquity?: string;
  cumFunding?: any;
  leverage?: any;
}

interface Order {
  coin: string;
  side: 'buy' | 'sell';
  sz: string;
  limitPx: string;
  oid: number;
  // Additional fields from API
  origSz?: string;
  reduceOnly?: boolean;
  timestamp?: number;
}

export const WalletInfoScreen: React.FC = () => {
  const { user, logout } = usePrivy();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [closeOrderType, setCloseOrderType] = useState<'market' | 'limit'>('market');
  const [closeLimitPrice, setCloseLimitPrice] = useState('');
  const [closingPosition, setClosingPosition] = useState(false);
  const [cancelingOrder, setCancelingOrder] = useState(false);
  const [hyperliquidInstance, setHyperliquidInstance] = useState<Hyperliquid | null>(null);
  const [currentAssetPrice, setCurrentAssetPrice] = useState<number | null>(null);
  const [closePercentage, setClosePercentage] = useState(100);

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
        
        // Also get user open orders
        console.log('Getting user open orders...');
        const openOrders = await hyperliquid.info.getUserOpenOrders(mockWalletAddress);
        console.log('User open orders received:', openOrders);
        
        // Log each order individually for debugging
        if (openOrders && openOrders.length > 0) {
          openOrders.forEach((order: any, index: number) => {
            console.log(`Order ${index + 1}:`, {
              coin: order.coin,
              side: order.side,
              sz: order.sz,
              limitPx: order.limitPx,
              oid: order.oid,
              timestamp: order.timestamp
            });
          });
        }
        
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

        // Process positions from clearinghouse state
        if (accountInfo && accountInfo.assetPositions) {
          const positionData: Position[] = accountInfo.assetPositions
            .filter((pos: any) => {
              // Check if position has actual data and is not zero
              if (pos.position && typeof pos.position === 'object') {
                return parseFloat(pos.position.szi || '0') !== 0;
              }
              return false; // Skip if no position object
            })
            .map((pos: any) => {
              // Handle the actual data structure from the API
              if (pos.position && typeof pos.position === 'object') {
                // Structure where position contains the actual position data
                return {
                  coin: pos.position.coin || 'Unknown',
                  size: pos.position.szi || '0',
                  entryPx: pos.position.entryPx || '0',
                  unrealizedPnl: pos.position.unrealizedPnl || '0',
                  side: parseFloat(pos.position.szi || '0') > 0 ? 'long' : 'short',
                  // Additional fields
                  liquidationPx: pos.position.liquidationPx || '0',
                  marginUsed: pos.position.marginUsed || '0',
                  maxLeverage: pos.position.maxLeverage || '0',
                  positionValue: pos.position.positionValue || '0',
                  returnOnEquity: pos.position.returnOnEquity || '0',
                  cumFunding: pos.position.cumFunding,
                  leverage: pos.position.leverage,
                };
              } else {
                // Fallback to old structure
                return {
                  coin: pos.asset || pos.coin || 'Unknown',
                  size: pos.position || '0',
                  entryPx: pos.entryPx || pos.entryPrice || '0',
                  unrealizedPnl: pos.unrealizedPnl || pos.pnl || '0',
                  side: parseFloat(pos.position || '0') > 0 ? 'long' : 'short',
                };
              }
            });
          setPositions(positionData);
          console.log('Positions processed:', positionData);
        } else {
          console.log('No asset positions found, setting empty positions');
          setPositions([]);
        }

        // Process open orders from the separate API call
        if (openOrders && openOrders.length > 0) {
          const orderData: Order[] = openOrders.map((order: any) => ({
            coin: order.asset || order.coin || 'Unknown',
            side: order.side || 'buy',
            sz: order.sz || order.size || '0',
            limitPx: order.limitPx || order.price || '0',
            oid: order.oid || order.id || 0,
            // Additional fields
            origSz: order.origSz || '0',
            reduceOnly: order.reduceOnly || false,
            timestamp: order.timestamp || 0,
          }));
          setOrders(orderData);
          console.log('Orders processed:', orderData);
        } else {
          console.log('No open orders found, setting empty orders');
          setOrders([]);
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
      setPositions([]);
      setOrders([]);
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

  const handleClosePosition = async (position: Position) => {
    setSelectedPosition(position);
    setShowCloseModal(true);
    setClosePercentage(100); // Reset to 100%
    
    // Fetch current asset price
    if (hyperliquidInstance) {
      try {
        const allMids = await hyperliquidInstance.info.getAllMids();
        const price = allMids[position.coin];
        if (price) {
          setCurrentAssetPrice(parseFloat(price));
        }
      } catch (error) {
        console.error('Error fetching current price:', error);
        setCurrentAssetPrice(null);
      }
    }
  };

  const closePosition = async () => {
    if (!selectedPosition || !hyperliquidInstance) return;
    
    try {
      setClosingPosition(true);
      console.log('Closing position:', selectedPosition);
      
      let result: any;
      
      // Calculate the size to close based on percentage
      let sizeToClose = (parseFloat(selectedPosition.size) * closePercentage) / 100;
      
      // Ensure minimum order size (Hyperliquid typically requires at least 0.001)
      const minOrderSize = 0.001;
      if (sizeToClose < minOrderSize) {
        console.log(`Size ${sizeToClose} is below minimum ${minOrderSize}, adjusting to minimum`);
        sizeToClose = minOrderSize;
      }
      
      console.log('Original position size:', selectedPosition.size);
      console.log('Close percentage:', closePercentage);
      console.log('Calculated size to close:', sizeToClose);
      
      if (closeOrderType === 'market') {
        // Use marketClose method for market orders
        console.log('Closing position with market order...');
        result = await hyperliquidInstance.custom.marketClose(
          selectedPosition.coin,
          sizeToClose
        );
      } else {
        // Use limit order with reduce_only for limit orders
        console.log('Closing position with limit order...');
        
        // Get current market price for comparison
        const allMids = await hyperliquidInstance.info.getAllMids();
        const currentPrice = allMids[selectedPosition.coin];
        console.log('Current market price for', selectedPosition.coin, ':', currentPrice);
        console.log('Limit price set to:', closeLimitPrice);
        
        // Validate limit price is reasonable (within 50% of current price)
        const limitPrice = parseFloat(closeLimitPrice);
        const marketPrice = parseFloat(currentPrice);
        const priceDiff = Math.abs(limitPrice - marketPrice) / marketPrice;
        
        if (priceDiff > 0.5) {
          console.warn(`Limit price ${limitPrice} is ${(priceDiff * 100).toFixed(1)}% away from market price ${marketPrice}`);
          Alert.alert(
            'Warning', 
            `Limit price is very far from current market price. This might cause the order to be rejected.`
          );
        }
        
        const orderData = {
          coin: selectedPosition.coin,
          is_buy: selectedPosition.side === 'short', // Reverse the side to close
          sz: sizeToClose,
          limit_px: parseFloat(closeLimitPrice),
          order_type: { limit: { tif: 'Gtc' as const } },
          reduce_only: true, // Important: this ensures it only closes the position
        };
        
        console.log('Limit close order data:', orderData);
        result = await hyperliquidInstance.exchange.placeOrder(orderData);
        
        // Check the detailed response
        console.log('Full order response:', JSON.stringify(result, null, 2));
        
        // Check if there are any status messages in the response
        if (result.response && result.response.data && result.response.data.statuses) {
          const statuses = result.response.data.statuses;
          console.log('Order statuses:', statuses);
          
          // Check if any orders were rejected (look for 'error' field)
          const rejectedOrders = statuses.filter((status: any) => status.error);
          if (rejectedOrders.length > 0) {
            console.log('Rejected orders:', rejectedOrders);
            throw new Error(`Order rejected: ${JSON.stringify(rejectedOrders)}`);
          }
          
          // Check for successful orders (resting, filled, etc.)
          const successfulOrders = statuses.filter((status: any) => 
            status.resting || status.filled || status.status === 'ok'
          );
          if (successfulOrders.length > 0) {
            console.log('Successful orders:', successfulOrders);
          }
        }
      }
      
      console.log('Close position result:', result);
      
      // For limit orders, check if the order was placed successfully
      if (closeOrderType === 'limit') {
        // Wait a moment and then check if the order appears in open orders
        setTimeout(async () => {
          try {
            const openOrders = await hyperliquidInstance.info.getUserOpenOrders(mockWalletAddress);
            console.log('Current open orders after placing limit close:', openOrders);
            
            // Check if our order is in the list
            const ourOrder = openOrders.find((order: any) => 
              order.coin === selectedPosition.coin && 
              Math.abs(parseFloat(order.sz) - sizeToClose) < 0.0001
            );
            
            if (ourOrder) {
              console.log('Limit close order found in open orders:', ourOrder);
            } else {
              console.log('Limit close order not found in open orders - may have been filled immediately');
            }
          } catch (error) {
            console.error('Error checking open orders:', error);
          }
        }, 2000); // Wait 2 seconds
        
        Alert.alert(
          'Limit Order Placed', 
          `Limit close order placed successfully!\n${selectedPosition.side.toUpperCase()} ${sizeToClose.toFixed(6)} ${selectedPosition.coin} at $${closeLimitPrice}`
        );
      } else {
        Alert.alert(
          'Success', 
          `Position closed successfully!\n${selectedPosition.side.toUpperCase()} ${selectedPosition.size} ${selectedPosition.coin}`
        );
      }
      
      // Reset modal state
      setShowCloseModal(false);
      setSelectedPosition(null);
      setCloseOrderType('market');
      setCloseLimitPrice('');
      
      // Refresh data
      fetchAccountData();
      
    } catch (error) {
      console.error('Error closing position:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert('Error', `Failed to close position: ${errorMessage}`);
    } finally {
      setClosingPosition(false);
    }
  };

  const cancelOrder = async (order: Order) => {
    if (!hyperliquidInstance) return;
    
    try {
      setCancelingOrder(true);
      
      const cancelRequest = {
        coin: order.coin,
        o: order.oid,
      };
      
      await hyperliquidInstance.exchange.cancelOrder(cancelRequest);
      
      Alert.alert('Success', 'Order cancelled successfully');
      fetchAccountData();
    } catch (error) {
      console.error('ERROR Error cancelling order:', error);
      Alert.alert('Error', `Failed to cancel order: ${error}`);
    } finally {
      setCancelingOrder(false);
    }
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
        <Text style={styles.address}>{mockWalletAddress}</Text>
        <Text style={styles.mockNote}>📝 Using real Hyperliquid data</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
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

      {/* Open Positions Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Open Positions</Text>
        {positions.length > 0 ? (
          positions.map((position, index) => (
            <View key={index} style={styles.positionItem}>
              <View style={styles.positionHeader}>
                <Text style={styles.coinName}>{position.coin}</Text>
                <Text style={[
                  styles.sideIndicator,
                  { color: position.side === 'long' ? Colors.trading.bid : Colors.trading.ask }
                ]}>
                  {position.side.toUpperCase()}
                </Text>
              </View>
              
              {/* Position Details in Two Columns */}
              <View style={styles.twoColumnContainer}>
                <View style={styles.column}>
                  <Text style={styles.detailLabel}>Size:</Text>
                  <Text style={styles.detailValue}>{parseFloat(position.size).toFixed(6)}</Text>
                  
                  <Text style={styles.detailLabel}>Entry Price:</Text>
                  <Text style={styles.detailValue}>${parseFloat(position.entryPx).toFixed(2)}</Text>
                  
                  <Text style={styles.detailLabel}>Position Value:</Text>
                  <Text style={styles.detailValue}>${parseFloat(position.positionValue || '0').toFixed(2)}</Text>
                  
                  <Text style={styles.detailLabel}>Margin Used:</Text>
                  <Text style={styles.detailValue}>${parseFloat(position.marginUsed || '0').toFixed(4)}</Text>
                  
                  <Text style={styles.detailLabel}>Liquidation Price:</Text>
                  <Text style={styles.detailValue}>${parseFloat(position.liquidationPx || '0').toFixed(2)}</Text>
                </View>
                
                <View style={styles.column}>
                  <Text style={styles.detailLabel}>Side:</Text>
                  <Text style={[styles.detailValue, { color: position.side === 'long' ? Colors.trading.bid : Colors.trading.ask }]}>
                    {position.side.toUpperCase()}
                  </Text>
                  
                  <Text style={styles.detailLabel}>Unrealized PnL:</Text>
                  <Text style={[
                    styles.detailValue,
                    { color: parseFloat(position.unrealizedPnl) >= 0 ? Colors.trading.bid : Colors.trading.ask }
                  ]}>
                    ${parseFloat(position.unrealizedPnl).toFixed(4)}
                  </Text>
                  
                  <Text style={styles.detailLabel}>Actual Leverage:</Text>
                  <Text style={styles.detailValue}>{position.leverage?.value || '0'}x</Text>
                  
                  <Text style={styles.detailLabel}>Return on Equity:</Text>
                  <Text style={styles.detailValue}>{(parseFloat(position.returnOnEquity || '0') * 100).toFixed(2)}%</Text>
                  
                  <Text style={styles.detailLabel}>Coin:</Text>
                  <Text style={styles.detailValue}>{position.coin}</Text>
                </View>
              </View>
              
              {/* Funding and Leverage Info */}
              {position.cumFunding && (
                <View style={styles.fundingSection}>
                  <Text style={styles.fundingTitle}>Cumulative Funding:</Text>
                  <Text style={styles.fundingText}>{JSON.stringify(position.cumFunding, null, 2)}</Text>
                </View>
              )}
              

              
              {/* Close Position Buttons */}
              <View style={styles.closeButtonsContainer}>
                <TouchableOpacity
                  style={[styles.closeButton, styles.marketCloseButton]}
                  onPress={() => handleClosePosition(position)}
                >
                  <Text style={styles.closeButtonText}>Close Market</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.closeButton, styles.limitCloseButton]}
                  onPress={() => handleClosePosition(position)}
                >
                  <Text style={styles.closeButtonText}>Close Limit</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No open positions</Text>
        )}
      </View>

      {/* Open Orders Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Open Orders</Text>
        {orders.length > 0 ? (
          orders.map((order, index) => (
            <View key={index} style={styles.orderItem}>
              <View style={styles.orderHeader}>
                <Text style={styles.coinName}>{order.coin}</Text>
                <Text style={[
                  styles.sideIndicator,
                  { color: order.side === 'buy' ? Colors.trading.bid : Colors.trading.ask }
                ]}>
                  {order.side.toUpperCase()}
                </Text>
              </View>
              
              {/* Order Details in Two Columns */}
              <View style={styles.twoColumnContainer}>
                <View style={styles.column}>
                  <Text style={styles.detailLabel}>Size:</Text>
                  <Text style={styles.detailValue}>{parseFloat(order.sz).toFixed(6)}</Text>
                  
                  <Text style={styles.detailLabel}>Price:</Text>
                  <Text style={styles.detailValue}>${parseFloat(order.limitPx).toFixed(2)}</Text>
                  
                  <Text style={styles.detailLabel}>Original Size:</Text>
                  <Text style={styles.detailValue}>{parseFloat(order.origSz || '0').toFixed(6)}</Text>
                  
                  <Text style={styles.detailLabel}>Order ID:</Text>
                  <Text style={styles.detailValue}>{order.oid}</Text>
                </View>
                
                <View style={styles.column}>
                  <Text style={styles.detailLabel}>Side:</Text>
                  <Text style={[styles.detailValue, { color: order.side === 'buy' ? Colors.trading.bid : Colors.trading.ask }]}>
                    {order.side.toUpperCase()}
                  </Text>
                  
                  <Text style={styles.detailLabel}>Reduce Only:</Text>
                  <Text style={styles.detailValue}>{order.reduceOnly ? 'Yes' : 'No'}</Text>
                  
                  <Text style={styles.detailLabel}>Timestamp:</Text>
                  <Text style={styles.detailValue}>{new Date(order.timestamp || 0).toLocaleString()}</Text>
                  
                  <Text style={styles.detailLabel}>Coin:</Text>
                  <Text style={styles.detailValue}>{order.coin}</Text>
                </View>
              </View>
              
              {/* Cancel Order Button */}
              <View style={styles.cancelButtonContainer}>
                <TouchableOpacity
                  style={[styles.cancelButton, cancelingOrder && styles.cancelButtonDisabled]}
                  onPress={() => cancelOrder(order)}
                  disabled={cancelingOrder}
                >
                  <Text style={styles.cancelButtonText}>
                    {cancelingOrder ? 'Canceling...' : 'Cancel Order'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No open orders</Text>
        )}
      </View>

      {/* Logout Button at the bottom */}
      <View style={styles.logoutSection}>
        <TouchableOpacity style={styles.logoutButtonLarge} onPress={logout}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Close Position Modal */}
      <Modal
        visible={showCloseModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCloseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Close Position</Text>
              <TouchableOpacity
                onPress={() => setShowCloseModal(false)}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {selectedPosition && (
              <View style={styles.modalBody}>
                <Text style={styles.modalSubtitle}>
                  {selectedPosition.side.toUpperCase()} {selectedPosition.size} {selectedPosition.coin}
                </Text>
                
                {/* Current Price Display */}
                {currentAssetPrice && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Current Price</Text>
                    <Text style={styles.currentPriceText}>${currentAssetPrice.toFixed(2)}</Text>
                  </View>
                )}
                
                {/* Position Size Slider */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>
                    Close {closePercentage}% of Position
                  </Text>
                  <Slider
                    style={styles.slider}
                    minimumValue={1}
                    maximumValue={100}
                    value={closePercentage}
                    onValueChange={setClosePercentage}
                    step={1}
                    minimumTrackTintColor={Colors.ui.highlight}
                    maximumTrackTintColor={Colors.ui.border}
                    thumbTintColor={Colors.ui.highlight}
                  />
                  <View style={styles.sliderLabels}>
                    <Text style={styles.sliderLabel}>1%</Text>
                    <Text style={styles.sliderLabel}>100%</Text>
                  </View>
                  <Text style={styles.sizeToCloseText}>
                    Size to close: {((parseFloat(selectedPosition.size) * closePercentage) / 100).toFixed(6)} {selectedPosition.coin}
                  </Text>
                </View>
                
                {/* Order Type Selection */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Order Type</Text>
                  <View style={styles.toggleContainer}>
                    <TouchableOpacity
                      style={[
                        styles.toggleButton,
                        closeOrderType === 'market' && styles.toggleButtonActive,
                        { backgroundColor: closeOrderType === 'market' ? Colors.status.warning : Colors.background.tertiary }
                      ]}
                      onPress={() => setCloseOrderType('market')}
                    >
                      <Text style={[
                        styles.toggleButtonText,
                        { color: closeOrderType === 'market' ? Colors.text.primary : Colors.text.primary }
                      ]}>
                        MARKET
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.toggleButton,
                        closeOrderType === 'limit' && styles.toggleButtonActive,
                        { backgroundColor: closeOrderType === 'limit' ? Colors.ui.highlight : Colors.background.tertiary }
                      ]}
                      onPress={() => setCloseOrderType('limit')}
                    >
                      <Text style={[
                        styles.toggleButtonText,
                        { color: closeOrderType === 'limit' ? Colors.text.primary : Colors.text.primary }
                      ]}>
                        LIMIT
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
                
                {/* Limit Price Input (conditional) */}
                {closeOrderType === 'limit' && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Limit Price</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={closeLimitPrice}
                      onChangeText={setCloseLimitPrice}
                      placeholder="Enter limit price"
                      keyboardType="numeric"
                      placeholderTextColor="#999"
                    />
                  </View>
                )}
                
                {/* Close Button */}
                <TouchableOpacity
                  style={[
                    styles.modalCloseButtonLarge,
                    closingPosition && styles.modalCloseButtonDisabled
                  ]}
                  onPress={closePosition}
                  disabled={closingPosition || (closeOrderType === 'limit' && !closeLimitPrice)}
                >
                  {closingPosition ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalCloseButtonText}>
                      Close Position
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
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
  positionItem: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: Colors.ui.highlight,
  },
  positionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  sideIndicator: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.background.secondary,
    borderWidth: 1,
    borderColor: Colors.trading.bid,
  },
  positionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  positionText: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '500',
    flex: 1,
    minWidth: '30%',
  },
  pnlText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    minWidth: '30%',
  },
  orderItem: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: Colors.status.warning,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  orderText: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '500',
    flex: 1,
    minWidth: '30%',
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
  detailText: {
    fontSize: 13,
    color: Colors.text.secondary,
    fontWeight: '400',
    flex: 1,
    minWidth: '45%',
    marginBottom: 4,
  },
  fundingSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: Colors.background.secondary,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  fundingTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ui.highlight,
    marginBottom: 6,
  },
  fundingText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  leverageSection: {
    marginTop: 8,
    padding: 12,
    backgroundColor: Colors.background.secondary,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  leverageTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.status.warning,
    marginBottom: 6,
  },
  leverageText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  closeButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  closeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  marketCloseButton: {
    backgroundColor: Colors.status.warning,
  },
  limitCloseButton: {
    backgroundColor: Colors.ui.highlight,
  },
  closeButtonText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 20,
    color: Colors.text.secondary,
  },
  modalBody: {
    gap: 16,
  },
  modalSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSection: {
    gap: 8,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.ui.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: Colors.background.tertiary,
    color: Colors.text.primary,
  },
  modalCloseButtonLarge: {
    backgroundColor: Colors.status.error,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  modalCloseButtonDisabled: {
    backgroundColor: Colors.ui.border,
  },
  modalCloseButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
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
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  toggleButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButtonContainer: {
    marginTop: 12,
  },
  cancelButton: {
    backgroundColor: Colors.status.error,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  cancelButtonDisabled: {
    backgroundColor: Colors.ui.border,
  },
  cancelButtonText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  currentPriceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.ui.highlight,
    textAlign: 'center',
    marginTop: 4,
  },
  slider: {
    width: '100%',
    height: 40,
    marginVertical: 10,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  sizeToCloseText: {
    fontSize: 14,
    color: Colors.text.primary,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '500',
  },
});
