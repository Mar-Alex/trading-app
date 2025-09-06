import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  FlatList,
} from 'react-native';
import { Hyperliquid } from 'hyperliquid';
import { Colors } from '../constants/Colors';
import { orderBookServiceFixed as orderBookService } from '../services/OrderBookServiceFixed';
import { OrderBook, OrderBookEntry } from '../types/OrderBook';

// Memoized components for better performance
const OrderBookRow = React.memo(({ 
  entry, 
  isAsk, 
  maxTotal, 
  formatPrice, 
  formatSize, 
  formatTotal 
}: {
  entry: OrderBookEntry;
  isAsk: boolean;
  maxTotal: number;
  formatPrice: (price: number) => string;
  formatSize: (size: number, price?: number) => string;
  formatTotal: (total: number, price?: number) => string;
}) => {
  const barWidth = maxTotal > 0 ? (entry.total / maxTotal) * 100 : 0;
  
  return (
    <View style={styles.orderBookRow}>
      <View style={styles.priceColumn}>
        <Text style={isAsk ? styles.askPrice : styles.bidPrice}>
          {formatPrice(entry.price)}
        </Text>
      </View>
      <View style={styles.sizeColumn}>
        <View style={styles.sizeContent}>
          <Text style={styles.sizeText}>{formatSize(entry.size, entry.price)}</Text>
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
        </View>
      </View>
      <View style={styles.totalColumn}>
        <Text style={styles.totalText}>{formatTotal(entry.total, entry.price)}</Text>
      </View>
    </View>
  );
});

const SpreadIndicator = React.memo(({ 
  orderBook, 
  formatPrice 
}: {
  orderBook: OrderBook;
  formatPrice: (price: number) => string;
}) => {
  if (orderBook.bids.length === 0 || orderBook.asks.length === 0) {
    return null;
  }

  const spread = orderBook.asks[0].price - orderBook.bids[0].price;
  const spreadPercentage = (spread / orderBook.asks[0].price * 100).toFixed(2);

  return (
    <View style={styles.spreadRow}>
      <View style={styles.spreadContent}>
        <Text style={styles.spreadLabel}>Spread</Text>
        <View style={styles.spreadValues}>
          <Text style={styles.spreadText}>{formatPrice(spread)}</Text>
          <Text style={styles.spreadPercentage}>({spreadPercentage}%)</Text>
        </View>
      </View>
    </View>
  );
});

const OrderBookScreenOptimized: React.FC = () => {
  const [orderBook, setOrderBook] = useState<OrderBook>({ bids: [], asks: [] });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<string>('BTC-PERP');
  const [hyperliquid, setHyperliquid] = useState<Hyperliquid | null>(null);
  const [availableAssets, setAvailableAssets] = useState<string[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [currencyMode, setCurrencyMode] = useState<'asset' | 'usd'>('asset');

  // Mock wallet address for testing
  const mockWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';

  // Currency conversion helper function
  const convertToUSD = useCallback((value: number, price: number) => {
    return value * price;
  }, []);

  // Memoized formatting functions to prevent recreation on every render
  const formatPrice = useCallback((price: number) => {
    if (currencyMode === 'usd') {
      return `$${price.toFixed(2)}`;
    }
    return price.toFixed(4);
  }, [currencyMode]);

  const formatSize = useCallback((size: number, price?: number) => {
    if (currencyMode === 'usd' && price) {
      const usdValue = convertToUSD(size, price);
      return `$${usdValue.toFixed(2)}`;
    }
    return size.toFixed(6);
  }, [currencyMode, convertToUSD]);

  const formatTotal = useCallback((total: number, price?: number) => {
    if (currencyMode === 'usd' && price) {
      const usdValue = convertToUSD(total, price);
      return `$${usdValue.toFixed(2)}`;
    }
    return total.toFixed(6);
  }, [currencyMode, convertToUSD]);

  // Memoized max total calculation
  const maxTotal = useMemo(() => {
    const maxBidTotal = orderBook.bids.length > 0 ? Math.max(...orderBook.bids.map(b => b.total)) : 0;
    const maxAskTotal = orderBook.asks.length > 0 ? Math.max(...orderBook.asks.map(a => a.total)) : 0;
    return Math.max(maxBidTotal, maxAskTotal);
  }, [orderBook.bids, orderBook.asks]);

  // Memoized connection status functions
  const getConnectionStatusText = useCallback(() => {
    switch (connectionStatus) {
      case 'connecting': return 'Connecting...';
      case 'connected': return 'Live';
      case 'disconnected': return 'Disconnected';
      case 'error': return 'Error';
      default: return 'Unknown';
    }
  }, [connectionStatus]);

  const getConnectionStatusColor = useCallback(() => {
    switch (connectionStatus) {
      case 'connecting': return '#FF9800';
      case 'connected': return '#4CAF50';
      case 'disconnected': return '#9E9E9E';
      case 'error': return '#F44336';
      default: return '#9E9E9E';
    }
  }, [connectionStatus]);

  // Memoized render functions for FlatList
  const renderAskRow = useCallback(({ item, index }: { item: OrderBookEntry; index: number }) => (
    <OrderBookRow
      key={`ask-${item.price}-${index}`}
      entry={item}
      isAsk={true}
      maxTotal={maxTotal}
      formatPrice={formatPrice}
      formatSize={formatSize}
      formatTotal={formatTotal}
    />
  ), [maxTotal, formatPrice, formatSize, formatTotal]);

  const renderBidRow = useCallback(({ item, index }: { item: OrderBookEntry; index: number }) => (
    <OrderBookRow
      key={`bid-${item.price}-${index}`}
      entry={item}
      isAsk={false}
      maxTotal={maxTotal}
      formatPrice={formatPrice}
      formatSize={formatSize}
      formatTotal={formatTotal}
    />
  ), [maxTotal, formatPrice, formatSize, formatTotal]);

  // Memoized key extractors for FlatList
  const keyExtractor = useCallback((item: OrderBookEntry, index: number) => 
    `${item.price}-${item.size}-${index}`, []);

  useEffect(() => {
    initializeSDK();
    initializeOrderBookService();
    
    return () => {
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
        enableWs: false,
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
      });

      orderBookService.on('maxReconnectAttemptsReached', () => {
        console.log('Max reconnection attempts reached, falling back to REST API polling');
        setConnectionStatus('error');
        setWsConnected(false);
        if (selectedAsset) {
          orderBookService.startPolling(selectedAsset);
        }
      });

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
        console.log('Subscribed to order book for:', selectedAsset);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (!wsConnected) {
        try {
          await orderBookService.connect();
          if (selectedAsset) {
            await orderBookService.subscribeToOrderBook(selectedAsset);
          }
        } catch (wsError) {
          console.error('WebSocket connection failed, falling back to REST API:', wsError);
          if (selectedAsset) {
            orderBookService.startPolling(selectedAsset);
          }
        }
      } else {
        if (selectedAsset) {
          await orderBookService.subscribeToOrderBook(selectedAsset);
        }
      }
    } catch (error) {
      console.error('Error refreshing order book:', error);
      if (selectedAsset) {
        orderBookService.startPolling(selectedAsset);
      }
    }
    setRefreshing(false);
  }, [wsConnected, selectedAsset]);

  const handleAssetSelect = useCallback((asset: string) => {
    setSelectedAsset(asset);
  }, []);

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

      {/* Order Book Headers */}
      <View style={styles.orderBookHeader}>
        <View style={styles.headerColumn}>
          <Text style={styles.headerText}>
            Price {currencyMode === 'usd' ? '(USD)' : `(${selectedAsset.replace('-PERP', '')})`}
          </Text>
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

      {/* Optimized Order Book Content using FlatList */}
      <View style={styles.orderBookContainer}>
        {/* Asks (Sell Orders) */}
        <FlatList
          data={orderBook.asks}
          renderItem={renderAskRow}
          keyExtractor={keyExtractor}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialNumToRender={10}
          windowSize={10}
          getItemLayout={(data, index) => ({
            length: 48, // Approximate row height
            offset: 48 * index,
            index,
          })}
          style={styles.flatListContainer}
        />

        {/* Spread Indicator */}
        <SpreadIndicator orderBook={orderBook} formatPrice={formatPrice} />

        {/* Bids (Buy Orders) */}
        <FlatList
          data={orderBook.bids}
          renderItem={renderBidRow}
          keyExtractor={keyExtractor}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialNumToRender={10}
          windowSize={10}
          getItemLayout={(data, index) => ({
            length: 48, // Approximate row height
            offset: 48 * index,
            index,
          })}
          style={styles.flatListContainer}
        />
      </View>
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
  flatListContainer: {
    flex: 1,
  },
  orderBookRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.separator,
    height: 48, // Fixed height for better performance
  },
  priceColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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

export default OrderBookScreenOptimized;
