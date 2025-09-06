import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Platform,
  Modal,
  Dimensions,
  ImageBackground,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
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

interface WorkingImageShareProps {
  position: PositionData;
  style?: any;
  backgroundImageUri?: string;
}

const WorkingImageShare: React.FC<WorkingImageShareProps> = ({ 
  position, 
  style,
  backgroundImageUri 
}) => {
  const [isSharing, setIsSharing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const viewRef = useRef<View>(null);

  // Different background images based on PnL
  const isProfit = position.pnl >= 0;
  
  const profitBackgroundImage = {
    uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Cat_August_2010-4.jpg/1200px-Cat_August_2010-4.jpg' // Green/positive trading theme
  };
  
  const lossBackgroundImage = {
    uri: 'https://www.webbox.co.uk/wp-content/uploads/2020/10/angry_cat_2-scaled-1568x1046-1.webp' // Red/negative trading theme
  };

  // Use custom background if provided, otherwise use PnL-based background
  const backgroundImage = backgroundImageUri 
    ? { uri: backgroundImageUri }
    : (isProfit ? profitBackgroundImage : lossBackgroundImage);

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
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant media library permission to save and share images.',
          [{ text: 'OK' }]
        );
        setIsSharing(false);
        return;
      }

      // Wait for the view to be fully rendered
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Try to capture the view
      try {
        const uri = await captureRef(viewRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        // Share the image only (no additional text message)
        if (Platform.OS === 'ios') {
          await Share.share({
            url: uri,
          });
        } else {
          await Share.share({
            url: uri,
            title: 'My Trading Position',
          });
        }

        // Clean up temporary file after a delay
        setTimeout(async () => {
          try {
            await FileSystem.deleteAsync(uri, { idempotent: true });
          } catch (error) {
            console.log('Cleanup error (non-critical):', error);
          }
        }, 5000);

      } catch (captureError) {
        console.log('Image capture failed, falling back to text sharing:', captureError);
        
        // Fallback to text sharing
        const message = createShareMessage(position);
        await Share.share({
          message,
          title: 'My Trading Position',
        });
      }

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

  const handleSaveToGallery = async () => {
    setIsSharing(true);
    try {
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant media library permission to save images.',
          [{ text: 'OK' }]
        );
        setIsSharing(false);
        return;
      }

      // Wait for the view to be fully rendered
      await new Promise(resolve => setTimeout(resolve, 2000));

      try {
        // Try to capture the view
        const uri = await captureRef(viewRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        // Save to gallery
        const asset = await MediaLibrary.createAssetAsync(uri);
        await MediaLibrary.createAlbumAsync('Hyperliquid Trading', asset, false);

        // Clean up temporary file
        setTimeout(async () => {
          try {
            await FileSystem.deleteAsync(uri, { idempotent: true });
          } catch (error) {
            console.log('Cleanup error (non-critical):', error);
          }
        }, 5000);

        Alert.alert(
          'Saved!',
          'Position image saved to your gallery.',
          [{ text: 'OK' }]
        );

      } catch (captureError) {
        console.log('Image capture failed:', captureError);
        Alert.alert(
          'Save Failed',
          'Unable to capture image. Please try again later.',
          [{ text: 'OK' }]
        );
      }

    } catch (error) {
      console.error('Error saving to gallery:', error);
      Alert.alert(
        'Save Failed',
        'Failed to save image to gallery. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSharing(false);
      setShowShareModal(false);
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
            <Text style={styles.pnlIndicator}>
              {isProfit ? '🚀 PROFIT' : '📉 LOSS'} - {isProfit ? 'Green Theme' : 'Red Theme'}
            </Text>
            
            {/* Preview with Background - This is what gets captured */}
            <View style={styles.previewContainer}>
              <View 
                ref={viewRef} 
                style={styles.captureContainer}
                collapsable={false}
              >
                <ImageBackground
                  source={backgroundImage}
                  style={styles.backgroundImage}
                  resizeMode="cover"
                >
                  {/* Overlay for better text readability */}
                  <View style={styles.overlay} />
                  
                  {/* Position Information */}
                  <View style={styles.contentContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                      <Text style={styles.appTitle}>🎯 Hyperliquid Trading</Text>
                    </View>
                    
                    {/* Main Content */}
                    <View style={styles.mainContent}>
                      {/* Trading Pair */}
                      <Text style={styles.pairText}>{position.pair}</Text>
                      
                      {/* Direction */}
                      <View style={styles.directionContainer}>
                        <Text style={[
                          styles.directionText,
                          { color: position.direction === 'BUY' ? '#4CAF50' : '#F44336' }
                        ]}>
                          {position.direction}
                        </Text>
                      </View>
                      
                      {/* PnL */}
                      <View style={styles.pnlContainer}>
                        <Text style={styles.pnlLabel}>Profit & Loss:</Text>
                        <Text style={[
                          styles.pnlValue,
                          { color: position.pnl >= 0 ? '#4CAF50' : '#F44336' }
                        ]}>
                          ${position.pnl.toFixed(4)}
                        </Text>
                      </View>
                      
                      {/* Additional Details */}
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
                      
                      {/* Timestamp */}
                      {position.timestamp && (
                        <Text style={styles.timestampText}>
                          {new Date(position.timestamp).toLocaleString()}
                        </Text>
                      )}
                    </View>
                    
                    {/* Footer */}
                    <View style={styles.footer}>
                      <Text style={styles.footerText}>
                        Generated by Hyperliquid Trading App
                      </Text>
                    </View>
                  </View>
                </ImageBackground>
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
                style={[styles.optionButton, styles.saveOption]}
                onPress={handleSaveToGallery}
                disabled={isSharing}
              >
                <Text style={styles.optionButtonText}>💾 Save to Gallery</Text>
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
    marginBottom: 8,
  },
  pnlIndicator: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginBottom: 20,
    textAlign: 'center',
  },
  previewContainer: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.background.primary,
  },
  captureContainer: {
    width: 300,
    height: 200,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'space-between',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  contentContainer: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginBottom: 8,
  },
  appTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pairText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginBottom: 8,
  },
  directionContainer: {
    marginBottom: 12,
  },
  directionText: {
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  pnlContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  pnlLabel: {
    fontSize: 14,
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginBottom: 4,
  },
  pnlValue: {
    fontSize: 20,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  detailText: {
    fontSize: 12,
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginBottom: 2,
  },
  timestampText: {
    fontSize: 10,
    color: '#cccccc',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginTop: 8,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10,
    color: '#cccccc',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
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
  saveOption: {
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

export default WorkingImageShare;
