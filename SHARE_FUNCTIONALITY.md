# Share Position Functionality

## Overview

The share functionality allows users to share their trading positions as images or text to social networks. This feature generates beautiful, branded images with position details including trading pair, direction, PnL, and other relevant information.

## Features

### 🎯 **Core Functionality**
- **Image Generation**: Creates branded images with position details
- **Social Media Sharing**: Direct sharing to social networks
- **Gallery Save**: Save images to device gallery
- **Text Sharing**: Share position details as text
- **Custom Branding**: Hyperliquid-themed design
- **Profit/Loss Indicators**: Visual indicators for gains and losses

### 📱 **Share Options**
1. **Share to Social Media**: Share image with text to social networks
2. **Save to Gallery**: Save image to device photo gallery
3. **Share as Text**: Share position details as plain text

## Implementation

### 1. **ShareButton Component**

```typescript
import ShareButton from './ShareButton';

<ShareButton
  position={{
    pair: 'BTC-PERP',
    direction: 'BUY',
    pnl: 1250.50,
    price: 45000.00,
    size: 0.1,
    timestamp: Date.now(),
  }}
/>
```

### 2. **Position Data Interface**

```typescript
interface PositionData {
  pair: string;           // Trading pair (e.g., 'BTC-PERP')
  direction: 'BUY' | 'SELL';  // Trade direction
  pnl: number;            // Profit/Loss amount
  price?: number;         // Entry price (optional)
  size?: number;          // Position size (optional)
  timestamp?: number;     // Trade timestamp (optional)
}
```

### 3. **Integration in HistoryScreen**

The share button is automatically added to each trade card in the history screen:

```typescript
<ShareButton
  position={{
    pair: fill.coin,
    direction: fill.side === 'B' ? 'BUY' : 'SELL',
    pnl: parseFloat(fill.closedPnl),
    price: parseFloat(fill.px),
    size: parseFloat(fill.sz),
    timestamp: fill.time,
  }}
/>
```

## File Structure

```
components/
├── ShareButton.tsx           # Main share component
├── SharePositionImage.tsx    # SVG image generator
├── ShareDemo.tsx            # Demo component
└── HistoryScreen.tsx        # Updated with share buttons

services/
└── ShareService.ts          # Share service utilities
```

## Dependencies

### Required Packages
- `react-native-view-shot`: For capturing views as images
- `expo-media-library`: For saving images to gallery
- `expo-file-system`: For file operations
- `react-native-svg`: For generating SVG images

### Installation
```bash
npm install expo-media-library expo-file-system react-native-view-shot
```

## Image Design

### Visual Elements
- **Background**: Dark theme (#1a1a1a) with rounded corners
- **Header**: App branding with "Hyperliquid Trading" title
- **Trading Pair**: Large, prominent display
- **Direction**: Color-coded (Green for BUY, Red for SELL)
- **PnL**: Highlighted with profit/loss colors
- **Additional Details**: Price, size, timestamp
- **Decorative Elements**: Profit/loss indicators and arrows
- **Footer**: App branding

### Color Scheme
- **Background**: #1a1a1a (Dark)
- **Header**: #2a2a2a (Darker)
- **Text**: #ffffff (White)
- **Secondary Text**: #cccccc (Light Gray)
- **Profit**: #4CAF50 (Green)
- **Loss**: #F44336 (Red)
- **Accent**: App highlight color

## Share Message Format

### Text Template
```
🚀 PROFIT on BTC-PERP!

Direction: BUY
PnL: $1250.5000
Price: $45000.00
Size: 0.100000

Traded on Hyperliquid 🎯
```

### Emoji Indicators
- **Profit**: 🚀 (Rocket)
- **Loss**: 📉 (Chart Down)
- **App**: 🎯 (Target)

## Usage Examples

### Basic Integration

```typescript
import React from 'react';
import ShareButton from './ShareButton';

const MyComponent = () => {
  const position = {
    pair: 'ETH-PERP',
    direction: 'SELL',
    pnl: -250.75,
    price: 3200.00,
    size: 0.5,
    timestamp: Date.now(),
  };

  return (
    <View>
      <ShareButton position={position} />
    </View>
  );
};
```

### Custom Styling

```typescript
<ShareButton
  position={position}
  style={{
    backgroundColor: '#custom-color',
    borderRadius: 12,
  }}
/>
```

## Permissions

### Required Permissions
- **Media Library**: To save images to gallery
- **Camera Roll**: To access saved images (iOS)
- **Storage**: To create temporary files

### Permission Handling
The component automatically requests permissions and shows appropriate alerts if denied.

## Error Handling

### Common Issues
1. **Permission Denied**: Shows alert to grant permissions
2. **Share Failed**: Shows retry option
3. **Image Generation Failed**: Falls back to text sharing
4. **Network Issues**: Handles offline scenarios

### Fallback Options
- If image generation fails, falls back to text sharing
- If sharing fails, shows error message with retry option
- If permissions denied, shows permission request dialog

## Performance Considerations

### Optimization
- **Lazy Loading**: Images generated only when needed
- **Memory Management**: Temporary files cleaned up after use
- **Efficient Rendering**: SVG-based image generation
- **Caching**: No caching to ensure fresh data

### Memory Usage
- **Temporary Files**: Automatically cleaned up
- **Image Size**: Optimized for social media (400x300px)
- **SVG Rendering**: Efficient vector graphics

## Customization

### 1. **Image Styling**

Modify `SharePositionImage.tsx`:

```typescript
// Change background color
<Rect
  width={width}
  height={height}
  fill="#custom-color"  // Your color
  rx="16"
  ry="16"
/>

// Change text colors
<SvgText
  fill="#custom-text-color"  // Your text color
>
```

### 2. **Share Message**

Modify the message template in `ShareButton.tsx`:

```typescript
const createShareMessage = (position: PositionData): string => {
  // Customize your message format
  return `Your custom message for ${position.pair}`;
};
```

### 3. **Button Styling**

Customize the share button appearance:

```typescript
const styles = StyleSheet.create({
  shareButton: {
    backgroundColor: '#your-color',
    borderRadius: 12,
    paddingHorizontal: 20,
    // ... other styles
  },
});
```

## Testing

### Demo Component
Use `ShareDemo.tsx` to test the functionality with sample data:

```typescript
import ShareDemo from './ShareDemo';

// Renders sample positions with share buttons
<ShareDemo />
```

### Test Cases
1. **Share to Social Media**: Test sharing to different platforms
2. **Save to Gallery**: Verify images are saved correctly
3. **Text Sharing**: Test text-only sharing
4. **Permission Handling**: Test permission requests
5. **Error Scenarios**: Test network failures and errors

## Social Media Optimization

### Image Specifications
- **Size**: 400x300px (optimal for social media)
- **Format**: PNG (high quality)
- **Aspect Ratio**: 4:3 (social media friendly)
- **File Size**: Optimized for quick sharing

### Platform Compatibility
- **Instagram**: Square format recommended
- **Twitter**: 16:9 format works well
- **Facebook**: 4:3 format optimal
- **LinkedIn**: Professional appearance

## Future Enhancements

### Planned Features
- [ ] **Custom Templates**: Multiple image templates
- [ ] **Watermark Options**: Custom watermarks
- [ ] **QR Codes**: Add QR codes to images
- [ ] **Statistics**: Add trading statistics
- [ ] **Achievements**: Add achievement badges
- [ ] **Social Integration**: Direct posting to platforms

### Advanced Features
- [ ] **Video Sharing**: Animated position updates
- [ ] **Portfolio Overview**: Share entire portfolio
- [ ] **Performance Charts**: Add performance graphs
- [ ] **Custom Branding**: User-specific branding

## Troubleshooting

### Common Issues

1. **"Permission Required" Alert**
   - Solution: Grant media library permission in device settings

2. **"Share Failed" Error**
   - Solution: Check internet connection and try again

3. **Image Not Generating**
   - Solution: Ensure all dependencies are installed

4. **Button Not Appearing**
   - Solution: Check if ShareButton is properly imported

### Debug Mode

Enable debug logging:

```typescript
// In ShareButton.tsx
console.log('Sharing position:', position);
console.log('Image generated:', uri);
```

## Support

For issues or questions:
1. Check the troubleshooting section
2. Verify all dependencies are installed
3. Check device permissions
4. Review console logs for errors
5. Create an issue in the project repository

---

**Note**: This feature requires device permissions for media library access. Users will be prompted to grant permissions when first using the share functionality.
