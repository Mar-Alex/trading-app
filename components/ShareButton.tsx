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
} from 'react-native';
import { Colors } from '../constants/Colors';
import ShareImageGenerator from './ShareImageGenerator';
import { ImageShareService } from '../services/ImageShareService';

const { width: screenWidth } = Dimensions.get('window');

interface PositionData {
  pair: string;
  direction: 'BUY' | 'SELL';
  pnl: number;
  price?: number;
  size?: number;
  timestamp?: number;
}

interface ShareButtonProps {
  position: PositionData;
  style?: any;
}

const ShareButton: React.FC<ShareButtonProps> = ({ position, style }) => {
  const [isSharing, setIsSharing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const viewRef = useRef<View>(null);

  const handleShare = async () => {
    setIsSharing(true);
    try {
      await ImageShareService.sharePositionImage(position, viewRef);
    } catch (error) {
      console.error('Error sharing position:', error);
      // Fallback to text sharing
      await ImageShareService.shareSimple(position);
    } finally {
      setIsSharing(false);
      setShowShareModal(false);
    }
  };

  const handleSaveToGallery = async () => {
    setIsSharing(true);
    try {
      await ImageShareService.saveToGallery(position, viewRef);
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

  const handleShareText = async () => {
    try {
      await ImageShareService.sharePositionText(position);
    } catch (error) {
      console.error('Error sharing position text:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position. Please try again.',
        [{ text: 'OK' }]
      );
    }
    setShowShareModal(false);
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
            
            {/* Preview Image */}
            <View style={styles.previewContainer}>
              <View ref={viewRef} style={styles.imageContainer}>
                <ShareImageGenerator position={position} width={300} height={200} />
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

              <TouchableOpacity
                style={[styles.optionButton, styles.textOption]}
                onPress={handleShareText}
              >
                <Text style={styles.optionButtonText}>📝 Share as Text</Text>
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
  },
  imageContainer: {
    width: 300,
    height: 200,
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
  textOption: {
    backgroundColor: Colors.ui.highlight,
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

export default ShareButton;
