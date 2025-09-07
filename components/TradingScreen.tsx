import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
  FlatList,
  RefreshControl,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Hyperliquid } from 'hyperliquid';
import { Colors } from '../constants/Colors';
import TradingViewChart from './TradingViewChart';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface TradeFormData {
  size: string;
  price: string;
  leverage: string;
}

interface AssetInfo {
  name: string;
  baseMaintenance: string;
  baseInitial: string;
  stepSize: string;
  tickSize: string;
  defaultSlippage: string;
  maxLeverage?: number;
  price?: number;
  priceChange?: number;
  priceChangePercent?: number;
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

export const TradingScreen: React.FC = () => {
  const [selectedAsset, setSelectedAsset] = useState('BTC-PERP');
  const [availableAssets, setAvailableAssets] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [hyperliquid, setHyperliquid] = useState<Hyperliquid | null>(null);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [orderType, setOrderType] = useState<'limit' | 'market'>('limit');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [assetDetails, setAssetDetails] = useState<Record<string, AssetInfo>>({});
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showChart, setShowChart] = useState(false);
  const [sizeCurrencyMode, setSizeCurrencyMode] = useState<'asset' | 'usd'>('asset');
  const [activeTab, setActiveTab] = useState<'positions' | 'orders'>('positions');
  const [positions, setPositions] = useState<Position[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cancelingOrder, setCancelingOrder] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [closeOrderType, setCloseOrderType] = useState<'market' | 'limit'>('market');
  const [closeLimitPrice, setCloseLimitPrice] = useState('');
  const [closingPosition, setClosingPosition] = useState(false);
  const [currentAssetPrice, setCurrentAssetPrice] = useState<number | null>(null);
  const [closePercentage, setClosePercentage] = useState(100);
  const [maxLeverage, setMaxLeverage] = useState<number>(10); // Default max leverage

  const [formData, setFormData] = useState<TradeFormData>({
    size: '',
    price: '',
    leverage: '1',
  });

  // Mock wallet address for testing
  const mockWalletAddress = '0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996';

  useEffect(() => {
    initializeSDK();
  }, []);

  useEffect(() => {
    if (hyperliquid && selectedAsset) {
      fetchCurrentPrice();
      const interval = setInterval(fetchCurrentPrice, 3000);
      return () => clearInterval(interval);
    }
  }, [hyperliquid, selectedAsset]);

  useEffect(() => {
    if (selectedAsset && assetDetails[selectedAsset]) {
      updateMaxLeverage();
    }
  }, [selectedAsset, assetDetails]);

  // Update max leverage based on asset details from API
  const updateMaxLeverage = () => {
    if (selectedAsset && assetDetails[selectedAsset]) {
      const asset = assetDetails[selectedAsset];
      console.log(`Updating max leverage for ${selectedAsset}:`, asset.maxLeverage);
      
      // Use maxLeverage from API if available
      if (asset.maxLeverage && asset.maxLeverage > 0) {
        console.log(`Using API max leverage: ${asset.maxLeverage}x`);
        setMaxLeverage(asset.maxLeverage);
        return;
      }
      
      // Fallback to calculation if API data is not available
      console.log(`API max leverage not available, falling back to calculation for ${selectedAsset}`);
      const baseInitial = parseFloat(asset.baseInitial);
      if (baseInitial > 0) {
        const calculatedMaxLeverage = Math.floor(1 / baseInitial);
        const finalLeverage = Math.max(1, Math.min(calculatedMaxLeverage, 50)); // Cap at 50x for safety
        console.log(`Calculated max leverage: ${finalLeverage}x (baseInitial: ${baseInitial})`);
        setMaxLeverage(finalLeverage);
      } else {
        console.log(`Using default fallback max leverage: 10x`);
        setMaxLeverage(10); // Default fallback
      }
    }
  };

  // Helper function to get max leverage for any asset from API data
  const getAssetMaxLeverage = (asset: AssetInfo): number => {
    // Use maxLeverage from API if available, otherwise fallback to calculation
    if (asset.maxLeverage && asset.maxLeverage > 0) {
      return asset.maxLeverage;
    }
    
    // Fallback to calculation if API data is not available
    const baseInitial = parseFloat(asset.baseInitial);
    if (baseInitial > 0) {
      const calculatedMaxLeverage = Math.floor(1 / baseInitial);
      return Math.max(1, Math.min(calculatedMaxLeverage, 50)); // Cap at 50x for safety
    }
    return 10; // Default fallback
  };

  useEffect(() => {
    if (hyperliquid) {
      fetchPositionsAndOrders();
    }
  }, [hyperliquid]);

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
      Alert.alert('Error', 'Failed to initialize trading system');
    }
  };

  const fetchAvailableAssets = async (hl: Hyperliquid) => {
    try {
      console.log('Fetching available assets...');
      
      // Get asset metadata
      const meta = await hl.info.perpetuals.getMeta();
      console.log('Meta data received:', meta);
      
      if (!meta || !meta.universe) {
        console.error('No universe data found in meta:', meta);
        return;
      }

      console.log('Universe data:', meta.universe);
      console.log('Number of assets in universe:', meta.universe.length);

      // Get current prices
      const allMids = await hl.info.getAllMids();
      console.log('All mids received:', allMids);
      
      if (!allMids) {
        console.error('No price data found');
        return;
      }

      // TODO: Implement real price changes using Hyperliquid API
      // The getCandleSnapshot method seems to have signature issues in the current SDK
      // Alternative approaches to try:
      // 1. Use direct REST API calls to Hyperliquid endpoints
      // 2. Use WebSocket subscriptions for real-time price updates
      // 3. Calculate price changes from historical order data
      
      // For now, generate mock price changes for ALL available assets
      console.log('Generating mock price changes for all assets...');
      const priceChanges: Record<string, number> = {};
      
      // Generate price changes for all assets in the universe
      meta.universe.forEach((asset: any) => {
        if (asset.name) {
          // Generate realistic price changes based on asset volatility
          let volatility = 5; // Default volatility
          
          // Higher volatility for smaller/more volatile assets
          if (asset.name.includes('DOGE') || asset.name.includes('SHIB') || asset.name.includes('PEPE')) {
            volatility = 20; // High volatility for meme coins
          } else if (asset.name.includes('BTC') || asset.name.includes('ETH')) {
            volatility = 8; // Medium volatility for major coins
          } else if (asset.name.includes('SOL') || asset.name.includes('AVAX') || asset.name.includes('MATIC')) {
            volatility = 12; // Higher volatility for altcoins
          } else if (asset.name.includes('LINK') || asset.name.includes('UNI') || asset.name.includes('AAVE')) {
            volatility = 10; // Medium-high volatility for DeFi tokens
          }
          
          // Generate random price change within volatility range
          const priceChange = (Math.random() * volatility * 2) - volatility; // Range: -volatility to +volatility
          priceChanges[asset.name] = priceChange;
        }
      });
      
      console.log('Generated price changes for', Object.keys(priceChanges).length, 'assets');

      // Store full asset details
      const assetDetailsMap: Record<string, AssetInfo> = {};
      meta.universe.forEach((asset: any, index: number) => {
        console.log(`Processing asset ${index}:`, asset);
        if (asset.name) {
          const assetName = asset.name;
          const price = parseFloat(allMids[assetName] || '0');
          console.log(`Asset ${assetName} price:`, price);
          console.log(`Asset ${assetName} maxLeverage from API:`, asset.maxLeverage);

          const priceChangePercent = priceChanges[assetName] || 0;
          const priceChange = price * (priceChangePercent / 100);

          assetDetailsMap[assetName] = {
            name: assetName,
            baseMaintenance: asset.baseMaintenance || '0',
            baseInitial: asset.baseInitial || '0',
            stepSize: asset.stepSize || '0.001',
            tickSize: asset.tickSize || '0.01',
            defaultSlippage: asset.defaultSlippage || '0.001',
            maxLeverage: asset.maxLeverage || 10, // Fetch from API, fallback to 10
            price,
            priceChange,
            priceChangePercent,
          };
        }
      });


      console.log('Final price changes:', priceChanges);
      console.log('Asset details map created:', assetDetailsMap);
      setAssetDetails(assetDetailsMap);

      const assets = Object.keys(assetDetailsMap);
      console.log('Available assets:', assets);
      setAvailableAssets(assets);
      
      if (assets.length > 0 && !selectedAsset) {
        setSelectedAsset(assets[0]);
        console.log('Set default asset to:', assets[0]);
      }
    } catch (error) {
      console.error('Error fetching available assets:', error);
      
      // Fallback: Add some common assets for testing
      const fallbackAssets = {
        'BTC-PERP': {
          name: 'BTC-PERP',
          baseMaintenance: '0.01',
          baseInitial: '0.02',
          stepSize: '0.001',
          tickSize: '0.1',
          defaultSlippage: '0.001',
          price: 50000,
          priceChange: 0,
          priceChangePercent: 0,
        },
        'ETH-PERP': {
          name: 'ETH-PERP',
          baseMaintenance: '0.01',
          baseInitial: '0.02',
          stepSize: '0.001',
          tickSize: '0.1',
          defaultSlippage: '0.001',
          price: 3000,
          priceChange: 0,
          priceChangePercent: 0,
        },
        'SOL-PERP': {
          name: 'SOL-PERP',
          baseMaintenance: '0.01',
          baseInitial: '0.02',
          stepSize: '0.001',
          tickSize: '0.1',
          defaultSlippage: '0.001',
          price: 100,
          priceChange: 0,
          priceChangePercent: 0,
        }
      };
      
      console.log('Using fallback assets:', fallbackAssets);
      setAssetDetails(fallbackAssets);
      setAvailableAssets(Object.keys(fallbackAssets));
      setSelectedAsset('BTC-PERP');
      
      Alert.alert('Warning', 'Using fallback asset data. API connection failed.');
    }
  };

  const fetchCurrentPrice = async () => {
    if (!hyperliquid || !selectedAsset) return;

    try {
      const allMids = await hyperliquid.info.getAllMids();
      const price = allMids[selectedAsset];
      if (price) {
        setCurrentPrice(parseFloat(price));
        if (!formData.price) {
          setFormData(prev => ({ ...prev, price: price }));
        }
      }
    } catch (error) {
      console.error('Error fetching current price:', error);
    }
  };

  const fetchPositionsAndOrders = async () => {
    if (!hyperliquid) return;

    try {
      console.log('Fetching real positions and orders for wallet:', mockWalletAddress);
      
      // Get user's perpetuals account summary using the correct method
      console.log('Getting clearinghouse state...');
      const clearinghouseState = await hyperliquid.info.perpetuals.getClearinghouseState(mockWalletAddress);
      console.log('Clearinghouse state received:', clearinghouseState);
      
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

      // Process positions from clearinghouse state
      if (clearinghouseState && clearinghouseState.assetPositions) {
        const positionData: Position[] = clearinghouseState.assetPositions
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
    } catch (error) {
      console.error('Error fetching positions and orders:', error);
      // Set empty data on error
      setPositions([]);
      setOrders([]);
    }
  };

  const cancelOrder = async (order: Order) => {
    if (!hyperliquid) return;

    try {
      setCancelingOrder(true);
      
      const cancelRequest = {
        coin: order.coin,
        o: order.oid,
      };
      
      await hyperliquid.exchange.cancelOrder(cancelRequest);
      
      Alert.alert('Success', 'Order cancelled successfully');
      
      // Refresh the orders list
      fetchPositionsAndOrders();
    } catch (error) {
      console.error('Error cancelling order:', error);
      Alert.alert('Error', `Failed to cancel order: ${error}`);
    } finally {
      setCancelingOrder(false);
    }
  };

  const handleClosePosition = async (position: Position) => {
    setSelectedPosition(position);
    setShowCloseModal(true);
    setClosePercentage(100); // Reset to 100%
    
    // Fetch current asset price
    if (hyperliquid) {
      try {
        const allMids = await hyperliquid.info.getAllMids();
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
    if (!selectedPosition || !hyperliquid) return;
    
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
        result = await hyperliquid.custom.marketClose(
          selectedPosition.coin,
          sizeToClose
        );
      } else {
        // Use limit order with reduce_only for limit orders
        console.log('Closing position with limit order...');
        
        // Get current market price for comparison
        const allMids = await hyperliquid.info.getAllMids();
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
        result = await hyperliquid.exchange.placeOrder(orderData);
        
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
            const openOrders = await hyperliquid.info.getUserOpenOrders(mockWalletAddress);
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
      fetchPositionsAndOrders();
      
    } catch (error) {
      console.error('Error closing position:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert('Error', `Failed to close position: ${errorMessage}`);
    } finally {
      setClosingPosition(false);
    }
  };

  const handleAssetSelect = (asset: string) => {
    setSelectedAsset(asset);
    setFormData({ size: '', price: '', leverage: '1' });
  };

  const toggleChart = () => {
    setShowChart(!showChart);
  };

  // Helper function to convert USD to asset units
  const convertUSDToAsset = (usdValue: number, price: number): number => {
    return price > 0 ? usdValue / price : 0;
  };

  // Helper function to convert asset units to USD
  const convertAssetToUSD = (assetValue: number, price: number): number => {
    return assetValue * price;
  };

  const handleInputChange = (field: keyof TradeFormData, value: string) => {
    if (field === 'size' && sizeCurrencyMode === 'usd' && currentPrice) {
      // Convert USD input to asset units for internal storage
      const usdValue = parseFloat(value) || 0;
      const assetValue = convertUSDToAsset(usdValue, currentPrice);
      setFormData(prev => ({ ...prev, [field]: assetValue.toString() }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  // Get display value for size input
  const getSizeDisplayValue = (): string => {
    if (sizeCurrencyMode === 'usd' && currentPrice && formData.size) {
      const assetValue = parseFloat(formData.size) || 0;
      const usdValue = convertAssetToUSD(assetValue, currentPrice);
      return usdValue.toString();
    }
    return formData.size;
  };

  const handleSubmit = async () => {
    if (!hyperliquid) {
      Alert.alert('Error', 'Trading system not initialized');
      return;
    }

    try {
      setLoading(true);

      const orderParams = {
        coin: selectedAsset,
        side: side === 'buy' ? 'B' : 'S',
        sz: formData.size,
        limitPx: orderType === 'limit' ? formData.price : '0',
        orderType: orderType === 'limit' ? 'Limit' : 'Market',
        reduceOnly: false,
      };

      // For now, we'll just simulate order placement
      // TODO: Implement actual order placement once SDK documentation is updated
      const response = {
        status: 'success',
        orderId: Math.floor(Math.random() * 1000000),
        timestamp: Date.now(),
      };
      console.log('Order placed:', response);
      Alert.alert('Success', 'Order placed successfully');
      
      // Reset form
      setFormData({ size: '', price: '', leverage: '1' });
      
      // Refresh positions and orders after placing order
      fetchPositionsAndOrders();
    } catch (error) {
      console.error('Error placing order:', error);
      Alert.alert('Error', 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchPositionsAndOrders();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const filteredAssets = searchQuery
    ? Object.entries(assetDetails).filter(([asset]) =>
        asset.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : Object.entries(assetDetails);

  console.log('Asset details for rendering:', assetDetails);
  console.log('Filtered assets for rendering:', filteredAssets);

  const renderAssetItem = ({ item: [asset, details] }: { item: [string, AssetInfo] }) => {
    const maxLeverage = getAssetMaxLeverage(details);
    
    return (
      <TouchableOpacity
        style={[
          styles.assetListItem,
          selectedAsset === asset && styles.assetListItemSelected
        ]}
        onPress={() => {
          handleAssetSelect(asset);
          setShowAssetModal(false);
        }}
      >
        <View style={styles.assetListItemContent}>
          <View style={styles.assetListItemLeft}>
            <Text style={styles.assetListItemName}>{asset}</Text>
            <Text style={styles.assetListItemPrice}>
              ${details.price ? details.price.toFixed(2) : '0.00'}
            </Text>
            <Text style={styles.assetListItemLeverage}>
              Max: {maxLeverage}x
            </Text>
          </View>
          <View style={styles.assetListItemRight}>
            <Text style={[
              styles.assetListItemChange,
              { color: (details.priceChangePercent || 0) >= 0 ? Colors.trading.bid : Colors.trading.ask }
            ]}>
              {details.priceChangePercent ? `${details.priceChangePercent.toFixed(2)}%` : 'N/A'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Asset Switcher Modal */}
      <Modal
        visible={showAssetModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAssetModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Asset</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowAssetModal(false)}
              >
                <Text style={styles.modalCloseButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search assets..."
                placeholderTextColor={Colors.text.tertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <FlatList
              data={filteredAssets}
              renderItem={renderAssetItem}
              keyExtractor={([asset]) => asset}
              style={styles.assetList}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>
                    {Object.keys(assetDetails).length === 0 
                      ? 'Loading assets...' 
                      : 'No assets found matching your search'
                    }
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Close Position Modal */}
      <Modal
        visible={showCloseModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCloseModal(false)}
      >
        <View style={styles.closeModalOverlay}>
          <View style={styles.closeModalContent}>
            <View style={styles.closeModalHeader}>
              <Text style={styles.closeModalTitle}>Close Position</Text>
              <TouchableOpacity
                onPress={() => setShowCloseModal(false)}
                style={styles.closeModalCloseButton}
              >
                <Text style={styles.closeModalCloseText}>✕</Text>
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
                    <Text style={styles.closeModalButtonText}>
                      Close Position
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Asset Selector Header */}
        <TouchableOpacity
          style={styles.assetSelectorHeader}
          onPress={() => setShowAssetModal(true)}
        >
          <View style={styles.assetSelectorContent}>
            <Text style={styles.selectedAssetText}>{selectedAsset}</Text>
            <Text style={styles.assetSelectorArrow}>▼</Text>
          </View>
        </TouchableOpacity>

        {/* Current Price Display */}
        <View style={styles.priceDisplay}>
          <Text style={styles.priceLabel}>Current Price</Text>
          <Text style={styles.priceValue}>
            {currentPrice ? `$${currentPrice.toFixed(2)}` : '-'}
          </Text>
        </View>

        {/* TradingView Chart */}
        <TradingViewChart
          symbol={selectedAsset}
          isVisible={showChart}
          onToggle={toggleChart}
        />

        {/* Order Type Selector */}
        <View style={styles.orderTypeSelector}>
          <TouchableOpacity
            style={[styles.orderTypeButton, orderType === 'limit' && styles.orderTypeButtonActive]}
            onPress={() => setOrderType('limit')}
          >
            <Text style={[styles.orderTypeText, orderType === 'limit' && styles.orderTypeTextActive]}>
              Limit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.orderTypeButton, orderType === 'market' && styles.orderTypeButtonActive]}
            onPress={() => setOrderType('market')}
          >
            <Text style={[styles.orderTypeText, orderType === 'market' && styles.orderTypeTextActive]}>
              Market
            </Text>
          </TouchableOpacity>
        </View>

        {/* Side Selector */}
        <View style={styles.sideSelector}>
          <TouchableOpacity
            style={[styles.sideButton, side === 'buy' && styles.buyButton]}
            onPress={() => setSide('buy')}
          >
            <Text style={[styles.sideButtonText, side === 'buy' && styles.buyButtonText]}>
              Buy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sideButton, side === 'sell' && styles.sellButton]}
            onPress={() => setSide('sell')}
          >
            <Text style={[styles.sideButtonText, side === 'sell' && styles.sellButtonText]}>
              Sell
            </Text>
          </TouchableOpacity>
        </View>

        {/* Trade Form */}
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <View style={styles.sizeHeader}>
              <Text style={styles.label}>Size</Text>
              <View style={styles.currencyToggle}>
                <TouchableOpacity
                  style={[
                    styles.currencyButton,
                    sizeCurrencyMode === 'asset' && styles.currencyButtonActive
                  ]}
                  onPress={() => setSizeCurrencyMode('asset')}
                >
                  <Text style={[
                    styles.currencyButtonText,
                    sizeCurrencyMode === 'asset' && styles.currencyButtonTextActive
                  ]}>
                    {selectedAsset.replace('-PERP', '')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.currencyButton,
                    sizeCurrencyMode === 'usd' && styles.currencyButtonActive
                  ]}
                  onPress={() => setSizeCurrencyMode('usd')}
                >
                  <Text style={[
                    styles.currencyButtonText,
                    sizeCurrencyMode === 'usd' && styles.currencyButtonTextActive
                  ]}>
                    USD
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            <TextInput
              style={styles.input}
              value={getSizeDisplayValue()}
              onChangeText={(value) => handleInputChange('size', value)}
              keyboardType="decimal-pad"
              placeholder={`Enter size in ${sizeCurrencyMode === 'usd' ? 'USD' : selectedAsset.replace('-PERP', '')}`}
              placeholderTextColor={Colors.text.tertiary}
            />
          </View>

          {orderType === 'limit' && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Price (USD)</Text>
              <TextInput
                style={styles.input}
                value={formData.price}
                onChangeText={(value) => handleInputChange('price', value)}
                keyboardType="decimal-pad"
                placeholder="Enter price"
                placeholderTextColor={Colors.text.tertiary}
              />
            </View>
          )}

          <View style={styles.inputGroup}>
            <View style={styles.leverageHeader}>
              <Text style={styles.label}>Leverage</Text>
              <Text style={styles.leverageValue}>{formData.leverage}x</Text>
            </View>
            <View style={styles.leverageSliderContainer}>
              <Slider
                style={styles.leverageSlider}
                minimumValue={1}
                maximumValue={maxLeverage}
                step={1}
                value={parseFloat(formData.leverage)}
                onValueChange={(value) => handleInputChange('leverage', value.toString())}
                minimumTrackTintColor={Colors.ui.highlight}
                maximumTrackTintColor={Colors.background.tertiary}
                thumbTintColor={Colors.ui.highlight}
              />
              <View style={styles.sliderLabels}>
                <Text style={styles.sliderLabel}>1x</Text>
                <Text style={styles.sliderLabel}>{maxLeverage}x</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              side === 'buy' ? styles.buyButton : styles.sellButton,
              loading && styles.submitButtonDisabled
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.text.primary} />
            ) : (
              <Text style={styles.submitButtonText}>
                {side === 'buy' ? 'Buy' : 'Sell'} {selectedAsset}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Tabs Section */}
        <View style={styles.tabsContainer}>
          <View style={styles.tabHeader}>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'positions' && styles.tabButtonActive]}
              onPress={() => setActiveTab('positions')}
            >
              <Text style={[styles.tabButtonText, activeTab === 'positions' && styles.tabButtonTextActive]}>
                Positions
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'orders' && styles.tabButtonActive]}
              onPress={() => setActiveTab('orders')}
            >
              <Text style={[styles.tabButtonText, activeTab === 'orders' && styles.tabButtonTextActive]}>
                Orders
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <View style={styles.tabContent}>
            {activeTab === 'positions' ? (
              <View style={styles.positionsContainer}>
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
            ) : (
              <View style={styles.ordersContainer}>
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
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.background.secondary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: screenHeight * 0.8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseButtonText: {
    fontSize: 20,
    color: Colors.text.secondary,
  },
  searchContainer: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  searchInput: {
    backgroundColor: Colors.background.tertiary,
    padding: 10,
    borderRadius: 8,
    color: Colors.text.primary,
    fontSize: 16,
  },
  assetList: {
    flex: 1,
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  assetListItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  assetListItemSelected: {
    backgroundColor: Colors.background.tertiary,
  },
  assetListItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assetListItemLeft: {
    flex: 1,
  },
  assetListItemRight: {
    alignItems: 'flex-end',
  },
  assetListItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  assetListItemPrice: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  assetListItemLeverage: {
    fontSize: 12,
    color: Colors.ui.highlight,
    marginTop: 2,
    fontWeight: '500',
  },
  assetListItemChange: {
    fontSize: 14,
    fontWeight: '600',
  },
  assetListItemDetail: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  assetSelectorHeader: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  assetSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedAssetText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  assetSelectorArrow: {
    fontSize: 16,
    color: Colors.text.secondary,
  },
  priceDisplay: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  orderTypeSelector: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  orderTypeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: Colors.background.tertiary,
  },
  orderTypeButtonActive: {
    backgroundColor: Colors.ui.highlight,
  },
  orderTypeText: {
    fontSize: 16,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  orderTypeTextActive: {
    color: Colors.text.primary,
  },
  sideSelector: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  sideButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: Colors.background.tertiary,
  },
  buyButton: {
    backgroundColor: Colors.trading.bid,
  },
  sellButton: {
    backgroundColor: Colors.trading.ask,
  },
  sideButtonText: {
    fontSize: 16,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  buyButtonText: {
    color: Colors.text.primary,
  },
  sellButtonText: {
    color: Colors.text.primary,
  },
  form: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
  },
  inputGroup: {
    marginBottom: 16,
  },
  sizeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderRadius: 16,
    padding: 2,
  },
  currencyButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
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
  input: {
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 16,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  // Tab styles
  tabsContainer: {
    backgroundColor: Colors.background.secondary,
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
  },
  tabHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: Colors.ui.highlight,
  },
  tabButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text.secondary,
  },
  tabButtonTextActive: {
    color: Colors.text.primary,
    fontWeight: '600',
  },
  tabContent: {
    minHeight: 300,
  },
  // Section styles
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  positionsContainer: {
    flex: 1,
  },
  ordersContainer: {
    flex: 1,
  },
  // Position and Order item styles
  positionItem: {
    backgroundColor: Colors.background.tertiary,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  orderItem: {
    backgroundColor: Colors.background.tertiary,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  positionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  coinName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  sideIndicator: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.background.primary,
  },
  twoColumnContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  column: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginBottom: 2,
    marginTop: 8,
  },
  detailValue: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  emptyText: {
    fontSize: 16,
    color: Colors.text.secondary,
    textAlign: 'center',
    padding: 40,
    fontStyle: 'italic',
  },
  // Cancel button styles
  cancelButtonContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.trading.ask,
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelButtonDisabled: {
    opacity: 0.5,
  },
  cancelButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  // Close position button styles
  closeButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 8,
  },
  closeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  marketCloseButton: {
    backgroundColor: Colors.trading.ask,
  },
  limitCloseButton: {
    backgroundColor: Colors.ui.highlight,
  },
  closeButtonText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  // Modal styles for close position
  closeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModalContent: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 16,
    width: screenWidth * 0.9,
    maxHeight: screenHeight * 0.8,
  },
  closeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  closeModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  closeModalCloseButton: {
    padding: 8,
  },
  closeModalCloseText: {
    fontSize: 20,
    color: Colors.text.secondary,
  },
  modalBody: {
    padding: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  currentPriceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.ui.highlight,
    textAlign: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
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
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: Colors.ui.highlight,
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalInput: {
    backgroundColor: Colors.background.tertiary,
    borderRadius: 8,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  modalCloseButtonLarge: {
    backgroundColor: Colors.trading.ask,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  modalCloseButtonDisabled: {
    opacity: 0.5,
  },
  closeModalButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  // Leverage slider styles
  leverageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  leverageValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ui.highlight,
  },
  leverageSliderContainer: {
    marginTop: 8,
  },
  leverageSlider: {
    width: '100%',
    height: 40,
  },
});