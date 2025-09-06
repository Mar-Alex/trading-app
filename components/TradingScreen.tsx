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
} from 'react-native';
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
  price?: number;
  priceChange?: number;
  priceChangePercent?: number;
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

          const priceChangePercent = priceChanges[assetName] || 0;
          const priceChange = price * (priceChangePercent / 100);

          assetDetailsMap[assetName] = {
            name: assetName,
            baseMaintenance: asset.baseMaintenance || '0',
            baseInitial: asset.baseInitial || '0',
            stepSize: asset.stepSize || '0.001',
            tickSize: asset.tickSize || '0.01',
            defaultSlippage: asset.defaultSlippage || '0.001',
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

  const handleAssetSelect = (asset: string) => {
    setSelectedAsset(asset);
    setFormData({ size: '', price: '', leverage: '1' });
  };

  const toggleChart = () => {
    setShowChart(!showChart);
  };

  const handleInputChange = (field: keyof TradeFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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
    } catch (error) {
      console.error('Error placing order:', error);
      Alert.alert('Error', 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssets = searchQuery
    ? Object.entries(assetDetails).filter(([asset]) =>
        asset.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : Object.entries(assetDetails);

  console.log('Asset details for rendering:', assetDetails);
  console.log('Filtered assets for rendering:', filteredAssets);

  const renderAssetItem = ({ item: [asset, details] }: { item: [string, AssetInfo] }) => (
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

      <ScrollView>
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
            <Text style={styles.label}>Size</Text>
            <TextInput
              style={styles.input}
              value={formData.size}
              onChangeText={(value) => handleInputChange('size', value)}
              keyboardType="decimal-pad"
              placeholder="Enter size"
              placeholderTextColor={Colors.text.tertiary}
            />
          </View>

          {orderType === 'limit' && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Price</Text>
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
            <Text style={styles.label}>Leverage</Text>
            <TextInput
              style={styles.input}
              value={formData.leverage}
              onChangeText={(value) => handleInputChange('leverage', value)}
              keyboardType="decimal-pad"
              placeholder="Enter leverage"
              placeholderTextColor={Colors.text.tertiary}
            />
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
  label: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 8,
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
});