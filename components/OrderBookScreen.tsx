import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Hyperliquid } from 'hyperliquid';
import { Colors } from '../constants/Colors';
import { orderBookServiceFixed as orderBookService } from '../services/OrderBookServiceFixed';
import { OrderBook, OrderBookEntry } from '../types/OrderBook';

const OrderBookScreen: React.FC = () => {
  const [orderBook, setOrderBook] = useState<OrderBook>({ bids: [], asks: [] });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<string>('BTC-PERP');
  const [hyperliquid, setHyperliquid] = useState<Hyperliquid | null>(null);
  const [availableAssets, setAvailableAssets] = useState<string[]>([]);
  const [maxTotal, setMaxTotal] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [currencyMode, setCurrencyMode] = useState<'asset' | 'usd'>('asset');
  const [accuracy, setAccuracy] = useState<number>(0.01); // Default accuracy step

  // Mock wallet address for testing
  const mockWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';

  useEffect(() => {
    initializeSDK();
    initializeOrderBookService();
    
    return () => {
      // Cleanup on unmount
      orderBookService.disconnect();
    };
  }, []);

  useEffect(() => {
    if (selectedAsset && wsConnected) {
      subscribeToOrderBook();
    }
    
    return () => {
      if (selectedAsset) {
        orderBookService.unsubscribeFromOrderBook(selectedAsset);
      }
    };
  }, [selectedAsset, wsConnected]);

  const initializeSDK = async () => {
    try {
      const hl = new Hyperliquid({
        enableWs: false, // We'll use our custom WebSocket service
        testnet: false,
        walletAddress: mockWalletAddress,
        privateKey: 'bcc9b98281a86af082fb4f362d2b8b78639b4f072b9fa1d655c948075143b1e7',
      });
      
      await hl.ensureInitialized();
      setHyperliquid(hl);
      fetchAvailableAssets(hl);
    } catch (error) {
      console.error('Failed to initialize Hyperliquid SDK:', error);
    }
  };

  const initializeOrderBookService = async () => {
    try {
      setConnectionStatus('connecting');
      
      // Set up event handlers
      orderBookService.on('open', () => {
        console.log('OrderBook WebSocket connected');
        setWsConnected(true);
        setConnectionStatus('connected');
      });

      orderBookService.on('close', () => {
        console.log('OrderBook WebSocket disconnected');
        setWsConnected(false);
        setConnectionStatus('disconnected');
      });

      orderBookService.on('error', (error: Error) => {
        console.error('OrderBook WebSocket error:', error);
        setWsConnected(false);
        setConnectionStatus('error');
      });

      orderBookService.on('orderBookUpdate', (orderBookData: OrderBook) => {
        console.log('Order book updated:', orderBookData);
        setOrderBook(orderBookData);
        
        // Calculate max total for visual scaling
        const maxBidTotal = orderBookData.bids.length > 0 ? Math.max(...orderBookData.bids.map(b => b.total)) : 0;
        const maxAskTotal = orderBookData.asks.length > 0 ? Math.max(...orderBookData.asks.map(a => a.total)) : 0;
        const maxTotalValue = Math.max(maxBidTotal, maxAskTotal);
        setMaxTotal(maxTotalValue);
      });

      orderBookService.on('maxReconnectAttemptsReached', () => {
        console.log('Max reconnection attempts reached, falling back to REST API polling');
        setConnectionStatus('error');
        setWsConnected(false);
        // Start REST API polling as fallback
        if (selectedAsset) {
          orderBookService.startPolling(selectedAsset);
        }
      });

      // Connect to WebSocket
      await orderBookService.connect();
    } catch (error) {
      console.error('Failed to initialize OrderBook service:', error);
      setConnectionStatus('error');
    }
  };

  const subscribeToOrderBook = async () => {
    try {
      if (wsConnected && selectedAsset) {
        await orderBookService.subscribeToOrderBook(selectedAsset);
        console.log(`Subscribed to order book for: ${selectedAsset}`);
      }
    } catch (error) {
      console.error('Failed to subscribe to order book:', error);
    }
  };

  const fetchAvailableAssets = async (hl: Hyperliquid) => {
    try {
      const meta = await hl.info.perpetuals.getMeta();
      if (meta && meta.universe) {
        const assets = meta.universe.map((asset: any) => asset.asset).filter(Boolean);
        setAvailableAssets(assets);
        if (assets.length > 0 && !selectedAsset) {
          setSelectedAsset(assets[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching available assets:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Try WebSocket first
      if (!wsConnected) {
        try {
          await orderBookService.connect();
          if (selectedAsset) {
            await orderBookService.subscribeToOrderBook(selectedAsset);
          }
        } catch (wsError) {
          console.error('WebSocket connection failed, falling back to REST API:', wsError);
          // Fallback to REST API polling
          if (selectedAsset) {
            orderBookService.startPolling(selectedAsset);
          }
        }
      } else {
        // If already connected, just resubscribe
        if (selectedAsset) {
          await orderBookService.subscribeToOrderBook(selectedAsset);
        }
      }
    } catch (error) {
      console.error('Error refreshing order book:', error);
      // Final fallback to REST API
      if (selectedAsset) {
        orderBookService.startPolling(selectedAsset);
      }
    }
    setRefreshing(false);
  };

  const handleAssetSelect = (asset: string) => {
    setSelectedAsset(asset);
  };

  // Currency conversion helper function
  const convertToUSD = (value: number, price: number) => {
    return value * price;
  };

  // Order grouping function based on accuracy
  const groupOrdersByAccuracy = (orders: OrderBookEntry[], isAsk: boolean): OrderBookEntry[] => {
    if (orders.length === 0) return [];
    
    const grouped = new Map<number, OrderBookEntry>();
    
    orders.forEach(order => {
      // Round price to the nearest accuracy step
      const roundedPrice = Math.round(order.price / accuracy) * accuracy;
      
      if (grouped.has(roundedPrice)) {
        // Combine with existing order at this price level
        const existing = grouped.get(roundedPrice)!;
        existing.size += order.size;
        existing.total += order.size;
      } else {
        // Create new grouped order
        grouped.set(roundedPrice, {
          price: roundedPrice,
          size: order.size,
          total: order.size
        });
      }
    });
    
    // Convert back to array and recalculate totals
    const result = Array.from(grouped.values());
    
    // Sort from high to low (descending order) for both bids and asks
    result.sort((a, b) => b.price - a.price);
    
    // Recalculate cumulative totals
    let cumulativeTotal = 0;
    if (isAsk) {
      // For asks, accumulate from lowest to highest price (reverse order)
      result.reverse().forEach(order => {
        cumulativeTotal += order.size;
        order.total = cumulativeTotal;
      });
      // Reverse back to high-to-low display order
      result.reverse();
    } else {
      // For bids, accumulate from highest to lowest price (normal order)
      result.forEach(order => {
        cumulativeTotal += order.size;
        order.total = cumulativeTotal;
      });
    }
    
    return result;
  };


  const formatPrice = (price: number) => {
    return `$${price.toFixed(2)}`;
  };

  const formatSize = (size: number, price?: number) => {
    if (currencyMode === 'usd' && price) {
      const usdValue = convertToUSD(size, price);
      return `$${usdValue.toFixed(2)}`;
    }
    return size.toFixed(6);
  };

  const formatTotal = (total: number, price?: number) => {
    if (currencyMode === 'usd' && price) {
      const usdValue = convertToUSD(total, price);
      return `$${usdValue.toFixed(2)}`;
    }
    return total.toFixed(6);
  };


  // Create grouped order book based on accuracy
  const groupedOrderBook = {
    bids: groupOrdersByAccuracy(orderBook.bids, false),
    asks: groupOrdersByAccuracy(orderBook.asks, true)
  };

  // Debug logging
  console.log(`Accuracy: ${accuracy}, Raw orders - Bids: ${orderBook.bids.length}, Asks: ${orderBook.asks.length}`);
  console.log(`Grouped orders - Bids: ${groupedOrderBook.bids.length}, Asks: ${groupedOrderBook.asks.length}`);

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return 'Live';
      case 'disconnected':
        return 'Disconnected';
      case 'error':
        return 'Error';
      default:
        return 'Unknown';
    }
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connecting':
        return '#FF9800';
      case 'connected':
        return '#4CAF50';
      case 'disconnected':
        return '#9E9E9E';
      case 'error':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const SizeBar = ({ size, total, isAsk }: { size: number; total: number; isAsk: boolean }) => {
    const barWidth = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
    
    return (
      <View style={styles.sizeBarContainer}>
        <View style={styles.sizeBarBackground}>
          <View 
            style={[
              styles.sizeBar,
              {
                width: `${barWidth}%`,
                backgroundColor: isAsk ? Colors.trading.ask : Colors.trading.bid,
              }
            ]} 
          />
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading order book...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Order Book</Text>
          <View style={[styles.connectionStatus, { backgroundColor: getConnectionStatusColor() }]}>
            <Text style={styles.connectionStatusText}>
              {wsConnected ? '●' : '○'} {getConnectionStatusText()}
            </Text>
          </View>
        </View>
        <Text style={styles.subtitle}>{selectedAsset}</Text>
      </View>

      {/* Asset Selector */}
      <View style={styles.assetSelector}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {availableAssets.map((asset) => (
            <TouchableOpacity
              key={asset}
              style={[
                styles.assetButton,
                selectedAsset === asset && styles.assetButtonActive
              ]}
              onPress={() => handleAssetSelect(asset)}
            >
              <Text style={[
                styles.assetButtonText,
                selectedAsset === asset && styles.assetButtonTextActive
              ]}>
                {asset}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Currency Switcher */}
      <View style={styles.currencySwitcher}>
        <Text style={styles.currencySwitcherLabel}>Display:</Text>
        <View style={styles.currencyToggle}>
          <TouchableOpacity
            style={[
              styles.currencyButton,
              currencyMode === 'asset' && styles.currencyButtonActive
            ]}
            onPress={() => setCurrencyMode('asset')}
          >
            <Text style={[
              styles.currencyButtonText,
              currencyMode === 'asset' && styles.currencyButtonTextActive
            ]}>
              {selectedAsset.replace('-PERP', '')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.currencyButton,
              currencyMode === 'usd' && styles.currencyButtonActive
            ]}
            onPress={() => setCurrencyMode('usd')}
          >
            <Text style={[
              styles.currencyButtonText,
              currencyMode === 'usd' && styles.currencyButtonTextActive
            ]}>
              USD
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Accuracy Switcher */}
      <View style={styles.accuracySwitcher}>
        <Text style={styles.accuracySwitcherLabel}>Accuracy:</Text>
        <View style={styles.accuracyToggle}>
          <TouchableOpacity
            style={[
              styles.accuracyButton,
              accuracy === 0.01 && styles.accuracyButtonActive
            ]}
            onPress={() => setAccuracy(0.01)}
          >
            <Text style={[
              styles.accuracyButtonText,
              accuracy === 0.01 && styles.accuracyButtonTextActive
            ]}>
              $0.01
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.accuracyButton,
              accuracy === 0.1 && styles.accuracyButtonActive
            ]}
            onPress={() => setAccuracy(0.1)}
          >
            <Text style={[
              styles.accuracyButtonText,
              accuracy === 0.1 && styles.accuracyButtonTextActive
            ]}>
              $0.10
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.accuracyButton,
              accuracy === 1 && styles.accuracyButtonActive
            ]}
            onPress={() => setAccuracy(1)}
          >
            <Text style={[
              styles.accuracyButtonText,
              accuracy === 1 && styles.accuracyButtonTextActive
            ]}>
              $1.00
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.accuracyButton,
              accuracy === 10 && styles.accuracyButtonActive
            ]}
            onPress={() => setAccuracy(10)}
          >
            <Text style={[
              styles.accuracyButtonText,
              accuracy === 10 && styles.accuracyButtonTextActive
            ]}>
              $10.00
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Order Book Headers */}
      <View style={styles.orderBookHeader}>
        <View style={styles.headerColumn}>
          <Text style={styles.headerText}>Price (USD)</Text>
        </View>
        <View style={styles.headerColumn}>
          <Text style={styles.headerText}>
            Size {currencyMode === 'usd' ? '(USD)' : `(${selectedAsset.replace('-PERP', '')})`}
          </Text>
        </View>
        <View style={styles.headerColumn}>
          <Text style={styles.headerText}>
            Total {currencyMode === 'usd' ? '(USD)' : `(${selectedAsset.replace('-PERP', '')})`}
          </Text>
        </View>
      </View>

      {/* Order Book Content */}
      <ScrollView 
        style={styles.orderBookContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Asks (Sell Orders) - Red */}
        {groupedOrderBook.asks.map((ask, index) => (
          <View key={`ask-${ask.price}-${index}`} style={styles.orderBookRow}>
            <View style={styles.priceColumn}>
              <Text style={styles.askPrice}>{formatPrice(ask.price)}</Text>
            </View>
            <View style={styles.sizeColumn}>
              <View style={styles.sizeContent}>
                <Text style={styles.sizeText}>{formatSize(ask.size, ask.price)}</Text>
                <SizeBar size={ask.size} total={ask.total} isAsk={true} />
              </View>
            </View>
            <View style={styles.totalColumn}>
              <Text style={styles.totalText}>{formatTotal(ask.total, ask.price)}</Text>
            </View>
          </View>
        ))}

        {/* Spread Indicator */}
        {orderBook.bids.length > 0 && orderBook.asks.length > 0 && (
          <View style={styles.spreadRow}>
            <View style={styles.spreadContent}>
              <Text style={styles.spreadLabel}>Spread</Text>
              <View style={styles.spreadValues}>
                <Text style={styles.spreadText}>
                  {formatPrice(orderBook.asks[0].price - orderBook.bids[0].price)}
                </Text>
                <Text style={styles.spreadPercentage}>
                  ({((orderBook.asks[0].price - orderBook.bids[0].price) / orderBook.asks[0].price * 100).toFixed(2)}%)
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Bids (Buy Orders) - Green */}
        {groupedOrderBook.bids.map((bid, index) => (
          <View key={`bid-${bid.price}-${index}`} style={styles.orderBookRow}>
            <View style={styles.priceColumn}>
              <Text style={styles.bidPrice}>{formatPrice(bid.price)}</Text>
            </View>
            <View style={styles.sizeColumn}>
              <View style={styles.sizeContent}>
                <Text style={styles.sizeText}>{formatSize(bid.size, bid.price)}</Text>
                <SizeBar size={bid.size} total={bid.total} isAsk={false} />
              </View>
            </View>
            <View style={styles.totalColumn}>
              <Text style={styles.totalText}>{formatTotal(bid.total, bid.price)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  connectionStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  connectionStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
  },
  assetSelector: {
    paddingVertical: 10,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  assetButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: Colors.background.tertiary,
  },
  assetButtonActive: {
    backgroundColor: Colors.ui.highlight,
  },
  assetButtonText: {
    fontSize: 14,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  assetButtonTextActive: {
    color: Colors.text.primary,
  },
  currencySwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  currencySwitcherLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderRadius: 20,
    padding: 2,
  },
  currencyButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 18,
  },
  currencyButtonActive: {
    backgroundColor: Colors.ui.highlight,
  },
  currencyButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.text.secondary,
  },
  currencyButtonTextActive: {
    color: Colors.text.primary,
  },
  accuracySwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  accuracySwitcherLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  accuracyToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderRadius: 20,
    padding: 2,
  },
  accuracyButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
  },
  accuracyButtonActive: {
    backgroundColor: Colors.ui.highlight,
  },
  accuracyButtonText: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.text.secondary,
  },
  accuracyButtonTextActive: {
    color: Colors.text.primary,
  },
  orderBookHeader: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  headerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  orderBookContainer: {
    flex: 1,
  },
  orderBookRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.separator,
  },
  priceColumn: {
    flex: 1,
    alignItems: 'center',
  },
  sizeColumn: {
    flex: 1,
    alignItems: 'center',
  },
  totalColumn: {
    flex: 1,
    alignItems: 'center',
  },
  askPrice: {
    fontSize: 14,
    color: Colors.trading.ask,
    fontWeight: '600',
  },
  bidPrice: {
    fontSize: 14,
    color: Colors.trading.bid,
    fontWeight: '600',
  },
  sizeText: {
    fontSize: 14,
    color: Colors.text.primary,
  },
  sizeContent: {
    width: '100%',
    alignItems: 'center',
  },
  sizeBarContainer: {
    width: '100%',
    marginTop: 2,
  },
  sizeBarBackground: {
    width: '100%',
    height: 4,
    backgroundColor: Colors.background.tertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  sizeBar: {
    height: '100%',
    borderRadius: 2,
  },
  totalText: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  spreadRow: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.tertiary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  spreadContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spreadLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  spreadValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spreadText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  spreadPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 16,
    color: Colors.text.secondary,
    marginTop: 50,
  },
});

export default OrderBookScreen;