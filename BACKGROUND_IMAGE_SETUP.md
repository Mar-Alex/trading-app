# Background Image Setup Guide

## How to Add Your Custom Background Image

The share functionality now creates images with your position details overlaid on a background image. Here's how to set up your custom background:

### 1. **Add Your Background Image**

You have several options for adding your background image:

#### Option A: Use a URL (Online Image)
```typescript
<CustomBackgroundShare
  position={position}
  backgroundImageUri="https://your-image-url.com/your-background.jpg"
/>
```

#### Option B: Use a Local Image
1. Add your image to the `assets/images/` folder
2. Import it in your component:
```typescript
import { Image } from 'react-native';

// In your component
const backgroundImage = require('../assets/images/your-background.jpg');

<CustomBackgroundShare
  position={position}
  backgroundImageUri={backgroundImage}
/>
```

#### Option C: Use the Default Background
If you don't specify a background, it will use a default trading-themed background.

### 2. **Current Implementation**

In `HistoryScreen.tsx`, the share button is currently set up like this:

```typescript
<CustomBackgroundShare
  position={{
    pair: fill.coin,
    direction: fill.side === 'B' ? 'BUY' : 'SELL',
    pnl: parseFloat(fill.closedPnl),
    price: parseFloat(fill.px),
    size: parseFloat(fill.sz),
    timestamp: fill.time,
  }}
  style={styles.shareButton}
  // Add your custom background image URL here:
  // backgroundImageUri="https://your-image-url.com/image.jpg"
/>
```

### 3. **To Add Your Background Image**

Simply uncomment and modify the `backgroundImageUri` line:

```typescript
<CustomBackgroundShare
  position={{
    pair: fill.coin,
    direction: fill.side === 'B' ? 'BUY' : 'SELL',
    pnl: parseFloat(fill.closedPnl),
    price: parseFloat(fill.px),
    size: parseFloat(fill.sz),
    timestamp: fill.time,
  }}
  style={styles.shareButton}
  backgroundImageUri="https://your-image-url.com/your-background.jpg"
/>
```

### 4. **Image Requirements**

For best results, your background image should be:
- **Size**: 400x300 pixels or larger
- **Format**: JPG, PNG, or WebP
- **Aspect Ratio**: 4:3 (landscape)
- **Quality**: High resolution for crisp text overlay

### 5. **Text Overlay Features**

The position details are overlaid on your background with:
- **Semi-transparent overlay** for better text readability
- **Text shadows** for better contrast
- **Color-coded elements** (green for profit, red for loss)
- **Professional typography** with proper spacing

### 6. **What Gets Overlaid**

The following information is displayed on your background:
- 🎯 **App branding** (top)
- **Trading pair** (e.g., "BTC-PERP")
- **Direction** (BUY/SELL with color coding)
- **Profit & Loss** (with color coding)
- **Price** (if available)
- **Size** (if available)
- **Timestamp** (when the trade occurred)
- **Footer branding** (bottom)

### 7. **Example Background Images**

Here are some good background image ideas:
- **Trading charts** with candlesticks
- **Financial graphs** and market data
- **Abstract patterns** with trading colors
- **Minimalist designs** with subtle textures
- **Your app's branding** colors and patterns

### 8. **Testing Your Background**

1. **Preview**: The modal shows a preview of how your image will look
2. **Share**: Test sharing to social media
3. **Save**: Test saving to gallery
4. **Adjust**: Modify the background if needed

### 9. **Troubleshooting**

#### Image Not Loading
- Check the URL is accessible
- Ensure the image format is supported
- Verify the URL doesn't require authentication

#### Text Not Readable
- The component automatically adds a dark overlay
- Text has shadows for better contrast
- You can adjust the overlay opacity in the component

#### Image Quality Issues
- Use high-resolution images (at least 400x300)
- Avoid heavily compressed images
- Test on different devices

### 10. **Customization Options**

You can further customize the overlay by modifying `CustomBackgroundShare.tsx`:

```typescript
// Adjust overlay opacity
<View style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]} />

// Change text colors
<Text style={[styles.pairText, { color: '#your-color' }]}>

// Modify text shadows
textShadowColor: 'rgba(0, 0, 0, 0.9)',
textShadowOffset: { width: 2, height: 2 },
textShadowRadius: 4,
```

### 11. **Quick Setup**

To quickly add your background image:

1. **Find your image URL** or add it to assets
2. **Open** `HistoryScreen.tsx`
3. **Find** the `CustomBackgroundShare` component
4. **Uncomment** the `backgroundImageUri` line
5. **Replace** the URL with your image
6. **Test** the share functionality

That's it! Your position details will now be overlaid on your custom background image when sharing to social media.
