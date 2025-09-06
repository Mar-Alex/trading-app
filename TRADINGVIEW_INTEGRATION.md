# TradingView Chart Integration

## Overview

This document describes the integration of TradingView advanced charts into the trading screen. The chart is hidden by default and expands on click, providing a professional trading experience with real-time data.

## Features

### 🎯 **Core Functionality**
- **Collapsible Interface**: Chart is hidden by default, expands on toggle
- **Real-time Data**: Live price updates from TradingView
- **Multiple Assets**: Support for all major trading pairs
- **Technical Indicators**: RSI, MACD, Volume analysis
- **Dark Theme**: Optimized for dark mode interface
- **Mobile Optimized**: Touch-friendly controls and responsive design

### 📊 **Chart Features**
- **Timeframes**: 1m, 5m, 15m, 1h, 4h, 1d, 1w, 1M
- **Indicators**: RSI, MACD, Volume, Moving Averages
- **Drawing Tools**: Trend lines, support/resistance levels
- **Price Alerts**: Set price notifications
- **Multiple Chart Types**: Candlestick, Line, Area, Bar

## Implementation

### 1. **TradingViewChart Component**

```typescript
import TradingViewChart from './TradingViewChart';

<TradingViewChart
  symbol={selectedAsset}
  isVisible={showChart}
  onToggle={toggleChart}
/>
```

### 2. **State Management**

```typescript
const [showChart, setShowChart] = useState(false);

const toggleChart = () => {
  setShowChart(!showChart);
};
```

### 3. **Symbol Mapping**

The component automatically maps Hyperliquid symbols to TradingView symbols:

```typescript
const getTradingViewSymbol = (hyperliquidSymbol: string): string => {
  const symbolMap: Record<string, string> = {
    'BTC-PERP': 'BINANCE:BTCUSDT',
    'ETH-PERP': 'BINANCE:ETHUSDT',
    'SOL-PERP': 'BINANCE:SOLUSDT',
    // ... more mappings
  };
  return symbolMap[hyperliquidSymbol] || 'BINANCE:BTCUSDT';
};
```

## File Structure

```
components/
├── TradingViewChart.tsx          # Main chart component
├── TradingViewDemo.tsx           # Demo component
└── TradingScreen.tsx             # Updated with chart integration
```

## Component Props

### TradingViewChart Props

| Prop | Type | Description |
|------|------|-------------|
| `symbol` | `string` | Hyperliquid trading pair (e.g., 'BTC-PERP') |
| `isVisible` | `boolean` | Whether chart is expanded or collapsed |
| `onToggle` | `() => void` | Function to toggle chart visibility |

## Styling

### Chart Container
- **Height**: 300px when expanded, 0px when collapsed
- **Animation**: Smooth slide and fade transitions
- **Background**: Dark theme (#1a1a1a)
- **Border**: Subtle border for visual separation

### Toggle Button
- **Position**: Above chart container
- **Style**: Clean button with icon and description
- **Animation**: Rotating arrow icon
- **Colors**: Matches app theme

## Performance Optimizations

### 1. **Lazy Loading**
- Chart only loads when expanded
- WebView is destroyed when collapsed
- Reduces memory usage

### 2. **Error Handling**
- Graceful fallback for network issues
- Retry mechanism for failed loads
- Loading states with spinners

### 3. **Memory Management**
- WebView cleanup on unmount
- Event listener cleanup
- Efficient re-renders with React.memo

## Supported Trading Pairs

| Hyperliquid Symbol | TradingView Symbol | Exchange |
|-------------------|-------------------|----------|
| BTC-PERP | BINANCE:BTCUSDT | Binance |
| ETH-PERP | BINANCE:ETHUSDT | Binance |
| SOL-PERP | BINANCE:SOLUSDT | Binance |
| AVAX-PERP | BINANCE:AVAXUSDT | Binance |
| MATIC-PERP | BINANCE:MATICUSDT | Binance |
| LINK-PERP | BINANCE:LINKUSDT | Binance |
| UNI-PERP | BINANCE:UNIUSDT | Binance |
| ATOM-PERP | BINANCE:ATOMUSDT | Binance |
| DOT-PERP | BINANCE:DOTUSDT | Binance |
| ADA-PERP | BINANCE:ADAUSDT | Binance |
| XRP-PERP | BINANCE:XRPUSDT | Binance |
| DOGE-PERP | BINANCE:DOGEUSDT | Binance |
| SHIB-PERP | BINANCE:SHIBUSDT | Binance |
| LTC-PERP | BINANCE:LTCUSDT | Binance |
| BCH-PERP | BINANCE:BCHUSDT | Binance |
| ETC-PERP | BINANCE:ETCUSDT | Binance |
| TRX-PERP | BINANCE:TRXUSDT | Binance |
| XLM-PERP | BINANCE:XLMUSDT | Binance |
| VET-PERP | BINANCE:VETUSDT | Binance |
| FIL-PERP | BINANCE:FILUSDT | Binance |

## Usage Examples

### Basic Integration

```typescript
import React, { useState } from 'react';
import TradingViewChart from './TradingViewChart';

const MyTradingScreen = () => {
  const [showChart, setShowChart] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState('BTC-PERP');

  return (
    <View>
      <TradingViewChart
        symbol={selectedAsset}
        isVisible={showChart}
        onToggle={() => setShowChart(!showChart)}
      />
    </View>
  );
};
```

### With Asset Selection

```typescript
const [selectedAsset, setSelectedAsset] = useState('BTC-PERP');
const [showChart, setShowChart] = useState(false);

// When asset changes, optionally hide chart
const handleAssetChange = (newAsset: string) => {
  setSelectedAsset(newAsset);
  setShowChart(false); // Hide chart when switching assets
};
```

## Customization

### 1. **Chart Configuration**

Modify the TradingView widget configuration in `TradingViewChart.tsx`:

```javascript
new TradingView.widget({
  "autosize": true,
  "symbol": "${tradingViewSymbol}",
  "interval": "15",                    // Default timeframe
  "timezone": "Etc/UTC",
  "theme": "dark",                     // Chart theme
  "style": "1",                        // Chart style (1=candles, 2=line, etc.)
  "studies": [                         // Technical indicators
    "RSI@tv-basicstudies",
    "MACD@tv-basicstudies",
    "Volume@tv-basicstudies"
  ],
  // ... more options
});
```

### 2. **Styling Customization**

Update the styles in `TradingViewChart.tsx`:

```typescript
const styles = StyleSheet.create({
  chartContainer: {
    height: 400, // Change chart height
    backgroundColor: '#000000', // Change background
  },
  toggleButton: {
    backgroundColor: '#your-color', // Change button color
  },
});
```

### 3. **Adding More Symbols**

Extend the symbol mapping:

```typescript
const symbolMap: Record<string, string> = {
  // Existing mappings...
  'NEW-PERP': 'BINANCE:NEWUSDT',
  'CUSTOM-PERP': 'COINBASE:CUSTOMUSD',
};
```

## Troubleshooting

### Common Issues

1. **Chart Not Loading**
   - Check internet connection
   - Verify symbol mapping
   - Check console for WebView errors

2. **Performance Issues**
   - Ensure chart is collapsed when not needed
   - Check for memory leaks in WebView
   - Monitor device performance

3. **Styling Issues**
   - Verify Colors constants are imported
   - Check for style conflicts
   - Ensure proper theme colors

### Debug Mode

Enable debug logging:

```typescript
// In TradingViewChart.tsx
console.log('Chart loading for symbol:', tradingViewSymbol);
console.log('Chart visibility:', isVisible);
```

## Future Enhancements

### Planned Features
- [ ] **Custom Timeframes**: Add more timeframe options
- [ ] **Chart Templates**: Save and load chart configurations
- [ ] **Price Alerts**: Set price notifications
- [ ] **Drawing Tools**: Enhanced drawing capabilities
- [ ] **Multiple Charts**: Side-by-side chart comparison
- [ ] **Chart Sharing**: Share chart screenshots
- [ ] **Custom Indicators**: Add custom technical indicators

### Performance Improvements
- [ ] **Chart Caching**: Cache chart data for offline viewing
- [ ] **Lazy Loading**: Load charts only when needed
- [ ] **Memory Optimization**: Better WebView memory management
- [ ] **Battery Optimization**: Reduce battery usage

## Dependencies

- `react-native-webview`: For WebView integration
- `react-native`: Core React Native components
- `@expo/vector-icons`: For icons (optional)

## Browser Compatibility

The TradingView widget works in:
- ✅ iOS Safari
- ✅ Android Chrome
- ✅ React Native WebView
- ✅ Modern browsers

## Security Considerations

- **HTTPS Only**: TradingView requires HTTPS for production
- **CSP Headers**: Content Security Policy may need adjustment
- **WebView Security**: WebView is sandboxed for security
- **Data Privacy**: No user data is stored locally

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review TradingView documentation
3. Check React Native WebView documentation
4. Create an issue in the project repository

---

**Note**: This integration uses TradingView's free widget. For advanced features, consider upgrading to TradingView's paid plans.
