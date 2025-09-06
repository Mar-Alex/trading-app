import { Alert, Share, Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { captureRef } from 'react-native-view-shot';

export interface PositionData {
  pair: string;
  direction: 'BUY' | 'SELL';
  pnl: number;
  price?: number;
  size?: number;
  timestamp?: number;
}

export class ImageShareService {
  /**
   * Generate and share position image
   */
  static async sharePositionImage(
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

      // Wait a bit for the view to be fully rendered
      await new Promise(resolve => setTimeout(resolve, 500));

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

      // Clean up temporary file after a delay
      setTimeout(async () => {
        try {
          await FileSystem.deleteAsync(uri, { idempotent: true });
        } catch (error) {
          console.log('Cleanup error (non-critical):', error);
        }
      }, 5000);

    } catch (error) {
      console.error('Error sharing position image:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position image. Please try again.',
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

      // Wait a bit for the view to be fully rendered
      await new Promise(resolve => setTimeout(resolve, 500));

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
   * Alternative method: Create a simple text-based share without image
   */
  static async shareSimple(position: PositionData): Promise<void> {
    try {
      const isProfit = position.pnl >= 0;
      const emoji = isProfit ? '🚀' : '📉';
      const status = isProfit ? 'PROFIT' : 'LOSS';
      
      const message = `${emoji} ${status} on ${position.pair}!\n\n` +
        `Direction: ${position.direction}\n` +
        `PnL: $${position.pnl.toFixed(4)}\n` +
        (position.price ? `Price: $${position.price.toFixed(2)}\n` : '') +
        (position.size ? `Size: ${position.size.toFixed(6)}\n` : '') +
        `\nTraded on Hyperliquid 🎯`;
      
      await Share.share({
        message,
        title: 'My Trading Position',
      });

    } catch (error) {
      console.error('Error sharing simple position:', error);
      Alert.alert(
        'Share Failed',
        'Failed to share position. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }
}
