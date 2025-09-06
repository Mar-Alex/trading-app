import { Alert, Share, Platform } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

export interface PositionData {
  pair: string;
  direction: 'BUY' | 'SELL';
  pnl: number;
  price?: number;
  size?: number;
  timestamp?: number;
}

export class ShareService {
  /**
   * Share position data as an image to social networks
   */
  static async sharePosition(
    position: PositionData,
    viewRef: React.RefObject<any>
  ): Promise<void> {
    try {
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant media library permission to save and share images.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Capture the view as an image
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });

      // Create share message
      const shareMessage = this.createShareMessage(position);

      // Share the image
      if (Platform.OS === 'ios') {
        await Share.share({
          url: uri,
          message: shareMessage,
        });
      } else {
        await Share.share({
          url: uri,
          message: shareMessage,
          title: 'My Trading Position',
        });
      }

      // Clean up temporary file
      await FileSystem.deleteAsync(uri, { idempotent: true });

    } catch (error) {
      console.error('Error sharing position:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Save position image to device gallery
   */
  static async saveToGallery(
    position: PositionData,
    viewRef: React.RefObject<any>
  ): Promise<void> {
    try {
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant media library permission to save images.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Capture the view as an image
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });

      // Save to gallery
      const asset = await MediaLibrary.createAssetAsync(uri);
      await MediaLibrary.createAlbumAsync('Hyperliquid Trading', asset, false);

      // Clean up temporary file
      await FileSystem.deleteAsync(uri, { idempotent: true });

      Alert.alert(
        'Saved!',
        'Position image saved to your gallery.',
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Error saving to gallery:', error);
      Alert.alert(
        'Save Failed',
        'Failed to save image to gallery. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Create share message text
   */
  private static createShareMessage(position: PositionData): string {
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
  }

  /**
   * Share position data as text only (fallback)
   */
  static async sharePositionText(position: PositionData): Promise<void> {
    try {
      const message = this.createShareMessage(position);
      
      await Share.share({
        message,
        title: 'My Trading Position',
      });

    } catch (error) {
      console.error('Error sharing position text:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Get available share options
   */
  static getShareOptions(): Array<{
    title: string;
    action: () => Promise<void>;
    icon: string;
  }> {
    return [
      {
        title: 'Share to Social Media',
        action: async () => {
          // This will be implemented in the component
        },
        icon: '📱',
      },
      {
        title: 'Save to Gallery',
        action: async () => {
          // This will be implemented in the component
        },
        icon: '💾',
      },
      {
        title: 'Share as Text',
        action: async () => {
          // This will be implemented in the component
        },
        icon: '📝',
      },
    ];
  }
}
