import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors } from '../constants/Colors';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface TradingViewChartProps {
  symbol: string;
  isVisible: boolean;
  onToggle: () => void;
}

// Map Hyperliquid symbols to TradingView symbols
const getTradingViewSymbol = (hyperliquidSymbol: string): string => {
  const symbolMap: Record<string, string> = {
    'BTC-PERP': 'BINANCE:BTCUSDT',
    'ETH-PERP': 'BINANCE:ETHUSDT',
    'SOL-PERP': 'BINANCE:SOLUSDT',
    'AVAX-PERP': 'BINANCE:AVAXUSDT',
    'MATIC-PERP': 'BINANCE:MATICUSDT',
    'LINK-PERP': 'BINANCE:LINKUSDT',
    'UNI-PERP': 'BINANCE:UNIUSDT',
    'ATOM-PERP': 'BINANCE:ATOMUSDT',
    'DOT-PERP': 'BINANCE:DOTUSDT',
    'ADA-PERP': 'BINANCE:ADAUSDT',
    'XRP-PERP': 'BINANCE:XRPUSDT',
    'DOGE-PERP': 'BINANCE:DOGEUSDT',
    'SHIB-PERP': 'BINANCE:SHIBUSDT',
    'LTC-PERP': 'BINANCE:LTCUSDT',
    'BCH-PERP': 'BINANCE:BCHUSDT',
    'ETC-PERP': 'BINANCE:ETCUSDT',
    'TRX-PERP': 'BINANCE:TRXUSDT',
    'XLM-PERP': 'BINANCE:XLMUSDT',
    'VET-PERP': 'BINANCE:VETUSDT',
    'FIL-PERP': 'BINANCE:FILUSDT',
  };
  
  return symbolMap[hyperliquidSymbol] || 'BINANCE:BTCUSDT';
};

const TradingViewChart: React.FC<TradingViewChartProps> = ({ 
  symbol, 
  isVisible, 
  onToggle 
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const heightAnim = useRef(new Animated.Value(0)).current;

  const tradingViewSymbol = getTradingViewSymbol(symbol);

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(heightAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(heightAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [isVisible, slideAnim, heightAnim]);

  const chartHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 500],
  });

  const chartHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>TradingView Chart</title>
      <script type="text/javascript" src="https://s3.tradingview.com/tv.js"></script>
      <style>
        body {
          margin: 0;
          padding: 0;
          background-color: #1a1a1a;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        #tradingview_chart {
          width: 100%;
          height: 500px;
        }
        .loading {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100%;
          color: #ffffff;
          font-size: 16px;
        }
        .error {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100%;
          color: #ff4444;
          font-size: 16px;
          text-align: center;
          padding: 20px;
        }
      </style>
    </head>
    <body>
      <div id="tradingview_chart"></div>
      <script type="text/javascript">
        try {
          new TradingView.widget({
            "autosize": true,
            "symbol": "${tradingViewSymbol}",
            "interval": "15",
            "timezone": "Etc/UTC",
            "theme": "dark",
            "style": "1",
            "locale": "en",
            "toolbar_bg": "#1a1a1a",
            "enable_publishing": false,
            "hide_top_toolbar": false,
            "hide_legend": false,
            "save_image": false,
            "container_id": "tradingview_chart",
            "studies": [
              "RSI@tv-basicstudies",
              "MACD@tv-basicstudies",
              "Volume@tv-basicstudies"
            ],
            "show_popup_button": false,
            "popup_width": "1000",
            "popup_height": "650",
            "no_referral_id": true,
            "referral_id": "",
            "withdateranges": true,
            "hide_side_toolbar": false,
            "allow_symbol_change": false,
            "details": true,
            "hotlist": false,
            "calendar": false,
            "news": false,
            "studies_overrides": {
              "volume.volume.color.0": "#00ff00",
              "volume.volume.color.1": "#ff0000",
              "volume.volume.transparency": 70,
              "rsi.rsi.color": "#ff6b6b",
              "macd.macd.color": "#4ecdc4",
              "macd.signal.color": "#ff6b6b",
              "macd.histogram.color": "#45b7d1"
            },
            "overrides": {
              "paneProperties.background": "#1a1a1a",
              "paneProperties.vertGridProperties.color": "#2a2a2a",
              "paneProperties.horzGridProperties.color": "#2a2a2a",
              "symbolWatermarkProperties.transparency": 90,
              "scalesProperties.textColor": "#ffffff",
              "scalesProperties.lineColor": "#2a2a2a"
            }
          });
          
          // Notify React Native that chart is loaded
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'chart_loaded',
            symbol: '${tradingViewSymbol}'
          }));
          
        } catch (error) {
          console.error('TradingView chart error:', error);
          document.body.innerHTML = '<div class="error">Failed to load chart. Please try again.</div>';
          
          // Notify React Native of error
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'chart_error',
            error: error.message
          }));
        }
      </script>
    </body>
    </html>
  `;

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      switch (message.type) {
        case 'chart_loaded':
          setIsLoading(false);
          setHasError(false);
          break;
        case 'chart_error':
          setIsLoading(false);
          setHasError(true);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  const handleWebViewError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <View style={styles.container}>
      {/* Chart Toggle Button */}
      <TouchableOpacity
        style={styles.toggleButton}
        onPress={onToggle}
        activeOpacity={0.7}
      >
        <View style={styles.toggleButtonContent}>
          <Text style={styles.toggleButtonText}>
            {isVisible ? 'Hide Chart' : 'Show Chart'}
          </Text>
          <Text style={[styles.toggleButtonIcon, isVisible && styles.toggleButtonIconRotated]}>
            ▼
          </Text>
        </View>
        <Text style={styles.toggleButtonSubtext}>
          {tradingViewSymbol} • Advanced TradingView Chart
        </Text>
      </TouchableOpacity>

      {/* Collapsible Chart Container */}
      <Animated.View
        style={[
          styles.chartContainer,
          {
            height: chartHeight,
            opacity: slideAnim,
          },
        ]}
      >
        {isVisible && (
          <View style={styles.chartWrapper}>
            {isLoading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.ui.highlight} />
                <Text style={styles.loadingText}>Loading chart...</Text>
              </View>
            )}
            
            {hasError && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Failed to load chart</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => {
                    setHasError(false);
                    setIsLoading(true);
                  }}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}

            <WebView
              source={{ html: chartHTML }}
              style={styles.webView}
              onMessage={handleWebViewMessage}
              onError={handleWebViewError}
              onLoadStart={() => setIsLoading(true)}
              onLoadEnd={() => setIsLoading(false)}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={false}
              mixedContentMode="compatibility"
              allowsInlineMediaPlayback={true}
              mediaPlaybackRequiresUserAction={false}
              scalesPageToFit={true}
              scrollEnabled={false}
              bounces={false}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  toggleButton: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ui.border,
  },
  toggleButtonContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  toggleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  toggleButtonIcon: {
    fontSize: 14,
    color: Colors.text.secondary,
    transform: [{ rotate: '0deg' }],
  },
  toggleButtonIconRotated: {
    transform: [{ rotate: '180deg' }],
  },
  toggleButtonSubtext: {
    fontSize: 12,
    color: Colors.text.tertiary,
  },
  chartContainer: {
    overflow: 'hidden',
    backgroundColor: Colors.background.primary,
  },
  chartWrapper: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background.primary,
    zIndex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.text.secondary,
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background.primary,
    padding: 20,
    zIndex: 1,
  },
  errorText: {
    fontSize: 16,
    color: Colors.trading.ask,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.ui.highlight,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
  },
});

export default TradingViewChart;
