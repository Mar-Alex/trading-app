import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Colors } from '../constants/Colors';
import TradingViewChart from './TradingViewChart';

const TradingViewDemo: React.FC = () => {
  const [selectedSymbol, setSelectedSymbol] = useState('BTC-PERP');
  const [showChart, setShowChart] = useState(false);

  const availableSymbols = [
    'BTC-PERP',
    'ETH-PERP',
    'SOL-PERP',
    'AVAX-PERP',
    'MATIC-PERP',
    'LINK-PERP',
    'UNI-PERP',
    'ATOM-PERP',
    'DOT-PERP',
    'ADA-PERP',
  ];

  const toggleChart = () => {
    setShowChart(!showChart);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>TradingView Chart Demo</Text>
        <Text style={styles.subtitle}>
          Advanced charting with real-time data
        </Text>
      </View>

      {/* Symbol Selector */}
      <View style={styles.symbolSelector}>
        <Text style={styles.symbolLabel}>Select Trading Pair:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {availableSymbols.map((symbol) => (
            <TouchableOpacity
              key={symbol}
              style={[
                styles.symbolButton,
                selectedSymbol === symbol && styles.symbolButtonActive,
              ]}
              onPress={() => setSelectedSymbol(symbol)}
            >
              <Text
                style={[
                  styles.symbolButtonText,
                  selectedSymbol === symbol && styles.symbolButtonTextActive,
                ]}
              >
                {symbol}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* TradingView Chart */}
      <TradingViewChart
        symbol={selectedSymbol}
        isVisible={showChart}
        onToggle={toggleChart}
      />

      {/* Features List */}
      <View style={styles.featuresContainer}>
        <Text style={styles.featuresTitle}>Chart Features:</Text>
        <View style={styles.featuresList}>
          <Text style={styles.featureItem}>• Real-time price data</Text>
          <Text style={styles.featureItem}>• Multiple timeframes (1m, 5m, 15m, 1h, 4h, 1d)</Text>
          <Text style={styles.featureItem}>• Technical indicators (RSI, MACD, Volume)</Text>
          <Text style={styles.featureItem}>• Dark theme optimized</Text>
          <Text style={styles.featureItem}>• Smooth animations</Text>
          <Text style={styles.featureItem}>• Collapsible interface</Text>
          <Text style={styles.featureItem}>• Mobile-optimized controls</Text>
        </View>
      </View>

      {/* Instructions */}
      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsTitle}>How to Use:</Text>
        <Text style={styles.instructionText}>
          1. Select a trading pair from the list above
        </Text>
        <Text style={styles.instructionText}>
          2. Tap "Show Chart" to expand the TradingView chart
        </Text>
        <Text style={styles.instructionText}>
          3. Use chart controls to analyze price movements
        </Text>
        <Text style={styles.instructionText}>
          4. Tap "Hide Chart" to collapse when done
        </Text>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
  },
  symbolSelector: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  symbolLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: 12,
  },
  symbolButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  symbolButtonActive: {
    backgroundColor: Colors.ui.highlight,
    borderColor: Colors.ui.highlight,
  },
  symbolButtonText: {
    fontSize: 14,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  symbolButtonTextActive: {
    color: Colors.text.primary,
    fontWeight: '600',
  },
  featuresContainer: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 12,
  },
  featuresList: {
    paddingLeft: 8,
  },
  featureItem: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 6,
    lineHeight: 20,
  },
  instructionsContainer: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 6,
    lineHeight: 20,
  },
});

export default TradingViewDemo;
