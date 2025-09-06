import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Colors } from '../constants/Colors';
import ShareButton from './ShareButton';

const ShareDemo: React.FC = () => {
  const samplePositions = [
    {
      pair: 'BTC-PERP',
      direction: 'BUY' as const,
      pnl: 1250.50,
      price: 45000.00,
      size: 0.1,
      timestamp: Date.now(),
    },
    {
      pair: 'ETH-PERP',
      direction: 'SELL' as const,
      pnl: -450.25,
      price: 3200.00,
      size: 0.5,
      timestamp: Date.now() - 3600000,
    },
    {
      pair: 'SOL-PERP',
      direction: 'BUY' as const,
      pnl: 890.75,
      price: 95.50,
      size: 10.0,
      timestamp: Date.now() - 7200000,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Share Position Demo</Text>
        <Text style={styles.subtitle}>
          Test the share functionality with sample positions
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {samplePositions.map((position, index) => (
          <View key={index} style={styles.positionCard}>
            <View style={styles.positionHeader}>
              <Text style={styles.pairText}>{position.pair}</Text>
              <Text style={[
                styles.directionText,
                { color: position.direction === 'BUY' ? '#4CAF50' : '#F44336' }
              ]}>
                {position.direction}
              </Text>
            </View>

            <View style={styles.positionDetails}>
              <Text style={styles.detailText}>
                Price: ${position.price?.toFixed(2)}
              </Text>
              <Text style={styles.detailText}>
                Size: {position.size?.toFixed(6)}
              </Text>
              <Text style={[
                styles.pnlText,
                { color: position.pnl >= 0 ? '#4CAF50' : '#F44336' }
              ]}>
                PnL: ${position.pnl.toFixed(4)}
              </Text>
            </View>

            <View style={styles.shareContainer}>
              <ShareButton position={position} />
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>How to Use:</Text>
        <Text style={styles.instructionText}>
          1. Tap the "📤 Share" button on any position
        </Text>
        <Text style={styles.instructionText}>
          2. Choose to share to social media, save to gallery, or share as text
        </Text>
        <Text style={styles.instructionText}>
          3. The image will include position details and PnL
        </Text>
        <Text style={styles.instructionText}>
          4. Share your trading success on social networks!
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
  content: {
    flex: 1,
    padding: 16,
  },
  positionCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  positionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pairText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  directionText: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.background.tertiary,
  },
  positionDetails: {
    marginBottom: 16,
  },
  detailText: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  pnlText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  shareContainer: {
    alignItems: 'flex-end',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
  },
  instructions: {
    padding: 20,
    backgroundColor: Colors.background.secondary,
    borderTopWidth: 1,
    borderTopColor: Colors.ui.border,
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

export default ShareDemo;
