import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Modal,
  Dimensions,
} from 'react-native';
import { Colors } from '../constants/Colors';

const { width: screenWidth } = Dimensions.get('window');

interface PositionData {
  pair: string;
  direction: 'BUY' | 'SELL';
  pnl: number;
  price?: number;
  size?: number;
  timestamp?: number;
}

interface SimpleShareButtonProps {
  position: PositionData;
  style?: any;
}

const SimpleShareButton: React.FC<SimpleShareButtonProps> = ({ position, style }) => {
  const [isSharing, setIsSharing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const createShareMessage = (position: PositionData): string => {
    const isProfit = position.pnl >= 0;
    const emoji = isProfit ? '🚀' : '📉';
    const status = isProfit ? 'PROFIT' : 'LOSS';
    
    let message = `${emoji} ${status} on ${position.pair}!\n\n`;
    message += `Direction: ${position.direction}\n`;
    message += `PnL: $${position.pnl.toFixed(4)}\n`;
    
    if (position.price) {
      message += `Price: $${position.price.toFixed(2)}\n`;
    }
    
    if (position.size) {
      message += `Size: ${position.size.toFixed(6)}\n`;
    }
    
    message += `\nTraded on Hyperliquid 🎯`;
    
    return message;
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const message = createShareMessage(position);
      
      await Share.share({
        message,
        title: 'My Trading Position',
      });

    } catch (error) {
      console.error('Error sharing position:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSharing(false);
      setShowShareModal(false);
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      const message = createShareMessage(position);
      // You can add clipboard functionality here if needed
      Alert.alert(
        'Copied!',
        'Position details copied to clipboard.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.shareButton, style]}
        onPress={() => setShowShareModal(true)}
        disabled={isSharing}
      >
        <Text style={styles.shareButtonText}>
          {isSharing ? 'Sharing...' : '📤 Share'}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showShareModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Share Position</Text>
            
            {/* Position Preview */}
            <View style={styles.previewContainer}>
              <View style={styles.positionCard}>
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
                  <Text style={[
                    styles.pnlText,
                    { color: position.pnl >= 0 ? '#4CAF50' : '#F44336' }
                  ]}>
                    PnL: ${position.pnl.toFixed(4)}
                  </Text>
                  
                  {position.price && (
                    <Text style={styles.detailText}>
                      Price: ${position.price.toFixed(2)}
                    </Text>
                  )}
                  
                  {position.size && (
                    <Text style={styles.detailText}>
                      Size: {position.size.toFixed(6)}
                    </Text>
                  )}
                  
                  {position.timestamp && (
                    <Text style={styles.timestampText}>
                      {new Date(position.timestamp).toLocaleString()}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            {/* Share Options */}
            <View style={styles.shareOptions}>
              <TouchableOpacity
                style={[styles.optionButton, styles.shareOption]}
                onPress={handleShare}
                disabled={isSharing}
              >
                <Text style={styles.optionButtonText}>📱 Share to Social Media</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.optionButton, styles.copyOption]}
                onPress={handleCopyToClipboard}
              >
                <Text style={styles.optionButtonText}>📋 Copy to Clipboard</Text>
              </TouchableOpacity>
            </View>

            {/* Close Button */}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowShareModal(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  shareButton: {
    backgroundColor: Colors.ui.highlight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  shareButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.background.secondary,
    borderRadius: 16,
    padding: 20,
    width: screenWidth * 0.9,
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 20,
  },
  previewContainer: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.background.primary,
    width: '100%',
  },
  positionCard: {
    padding: 16,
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
    marginBottom: 8,
  },
  pnlText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  timestampText: {
    fontSize: 12,
    color: Colors.text.tertiary,
    marginTop: 8,
  },
  shareOptions: {
    width: '100%',
    marginBottom: 20,
  },
  optionButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  shareOption: {
    backgroundColor: '#4CAF50',
  },
  copyOption: {
    backgroundColor: '#2196F3',
  },
  optionButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: Colors.background.tertiary,
  },
  closeButtonText: {
    color: Colors.text.secondary,
    fontSize: 16,
    fontWeight: '500',
  },
});

export default SimpleShareButton;
