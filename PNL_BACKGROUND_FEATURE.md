# PnL-Based Background Images Feature

## Overview

The share functionality now automatically selects different background images based on whether the trading position resulted in a profit or loss. This creates a more visually appealing and contextually relevant sharing experience.

## How It Works

### **Automatic Background Selection**

The system automatically chooses background images based on the PnL (Profit and Loss):

- **Positive PnL (Profit)** → Green/positive themed background
- **Negative PnL (Loss)** → Red/negative themed background

### **Background Images**

#### **Profit Background** 🚀
- **URL**: Green/positive trading theme
- **Theme**: Success, growth, positive vibes
- **Color Scheme**: Green tones, upward trends

#### **Loss Background** 📉
- **URL**: Red/negative trading theme  
- **Theme**: Caution, learning, market volatility
- **Color Scheme**: Red tones, downward trends

### **Visual Indicators**

The share modal now shows:
- **PnL Status**: 🚀 PROFIT or 📉 LOSS
- **Theme Indicator**: "Green Theme" or "Red Theme"
- **Live Preview**: Shows exactly how the shared image will look

## Implementation

### **Component Usage**

```typescript
<WorkingImageShare
  position={{
    pair: 'BTC-PERP',
    direction: 'BUY',
    pnl: 1250.50, // Positive = Green theme
    price: 45000.00,
    size: 0.1,
    timestamp: Date.now(),
  }}
  // backgroundImageUri is optional
  // If not provided, uses PnL-based selection
/>
```

### **Custom Background Override**

You can still override the automatic selection by providing a custom background:

```typescript
<WorkingImageShare
  position={position}
  backgroundImageUri="https://your-custom-image.jpg"
  // This will override the PnL-based selection
/>
```

## Features

### **Smart Selection**
- ✅ **Automatic**: No manual configuration needed
- ✅ **Contextual**: Matches the trading outcome
- ✅ **Visual**: Clear profit/loss indication
- ✅ **Professional**: High-quality background images

### **User Experience**
- ✅ **Clear Preview**: Shows which theme will be used
- ✅ **Consistent Branding**: Maintains app branding
- ✅ **Social Media Ready**: Optimized for sharing
- ✅ **Fallback Support**: Works even if images fail to load

## Customization

### **Changing Background Images**

To use different background images, modify the URLs in `WorkingImageShare.tsx`:

```typescript
const profitBackgroundImage = {
  uri: 'https://your-profit-image.jpg'
};

const lossBackgroundImage = {
  uri: 'https://your-loss-image.jpg'
};
```

### **Image Requirements**

For best results, background images should be:
- **Size**: 400x300 pixels or larger
- **Format**: JPG, PNG, or WebP
- **Aspect Ratio**: 4:3 (landscape)
- **Theme**: Match the profit/loss context
- **Quality**: High resolution for crisp text overlay

## Examples

### **Profit Position**
```
🚀 PROFIT - Green Theme
┌─────────────────────────────────────┐
│ 🎯 Hyperliquid Trading              │
│                                     │
│        BTC-PERP                     │
│        BUY                          │
│                                     │
│     Profit & Loss:                  │
│     $1250.5000                      │ ← Green background
│                                     │
│     Price: $45000.00                │
│     Size: 0.100000                  │
└─────────────────────────────────────┘
```

### **Loss Position**
```
📉 LOSS - Red Theme
┌─────────────────────────────────────┐
│ 🎯 Hyperliquid Trading              │
│                                     │
│        ETH-PERP                     │
│        SELL                         │
│                                     │
│     Profit & Loss:                  │
│     -$450.2500                      │ ← Red background
│                                     │
│     Price: $3200.00                 │
│     Size: 0.500000                  │
└─────────────────────────────────────┘
```

## Benefits

### **For Users**
- **Visual Context**: Immediately understand if it's profit or loss
- **Better Sharing**: More engaging social media posts
- **Professional Look**: High-quality, themed images
- **Emotional Connection**: Visual representation of trading outcomes

### **For Social Media**
- **Higher Engagement**: Themed images get more attention
- **Clear Messaging**: Visual profit/loss indication
- **Brand Consistency**: Maintains professional appearance
- **Shareability**: More likely to be shared by others

## Technical Details

### **Logic Flow**
1. **Calculate PnL**: Determine if position is profit or loss
2. **Select Background**: Choose appropriate themed image
3. **Render Preview**: Show user what will be shared
4. **Capture Image**: Generate final shareable image
5. **Share**: Send to social media platforms

### **Fallback Strategy**
- If custom background provided → Use custom
- If PnL is positive → Use profit background
- If PnL is negative → Use loss background
- If image fails to load → Fall back to text sharing

This feature enhances the sharing experience by providing contextually relevant and visually appealing images that better represent the trading outcome! 🎯
