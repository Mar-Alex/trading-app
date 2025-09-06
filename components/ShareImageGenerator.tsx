import React from 'react';
import { View, Text, StyleSheet, Dimensions, ImageBackground } from 'react-native';
import Svg, { Rect, Text as SvgText, G, Defs, LinearGradient, Stop } from 'react-native-svg';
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

interface ShareImageGeneratorProps {
  position: PositionData;
  width?: number;
  height?: number;
}

const ShareImageGenerator: React.FC<ShareImageGeneratorProps> = ({
  position,
  width = 400,
  height = 300,
}) => {
  const isProfit = position.pnl >= 0;
  const pnlColor = isProfit ? '#4CAF50' : '#F44336';
  const directionColor = position.direction === 'BUY' ? '#4CAF50' : '#F44336';

  return (
    <View style={[styles.container, { width, height }]}>
      {/* Background with gradient */}
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="backgroundGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#1a1a1a" />
            <Stop offset="50%" stopColor="#2a2a2a" />
            <Stop offset="100%" stopColor="#1a1a1a" />
          </LinearGradient>
          <LinearGradient id="headerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#333333" />
            <Stop offset="100%" stopColor="#444444" />
          </LinearGradient>
        </Defs>
        
        {/* Background */}
        <Rect
          width={width}
          height={height}
          fill="url(#backgroundGradient)"
          rx="16"
          ry="16"
        />
        
        {/* Decorative elements */}
        <Rect
          x="0"
          y="0"
          width={width}
          height="4"
          fill={isProfit ? '#4CAF50' : '#F44336'}
          opacity="0.8"
        />
        
        {/* Header */}
        <Rect
          x="0"
          y="0"
          width={width}
          height="60"
          fill="url(#headerGradient)"
          rx="16"
          ry="16"
        />
        
        {/* App Logo/Title */}
        <SvgText
          x={width / 2}
          y="35"
          fontSize="20"
          fontWeight="bold"
          fill="#ffffff"
          textAnchor="middle"
        >
          🎯 Hyperliquid Trading
        </SvgText>
        
        {/* Main Content */}
        <G>
          {/* Trading Pair */}
          <SvgText
            x="30"
            y="100"
            fontSize="28"
            fontWeight="bold"
            fill="#ffffff"
          >
            {position.pair}
          </SvgText>
          
          {/* Direction Badge */}
          <Rect
            x="30"
            y="110"
            width="80"
            height="30"
            fill={directionColor}
            rx="15"
            ry="15"
            opacity="0.2"
          />
          <SvgText
            x="70"
            y="130"
            fontSize="16"
            fontWeight="bold"
            fill={directionColor}
            textAnchor="middle"
          >
            {position.direction}
          </SvgText>
          
          {/* PnL Section */}
          <SvgText
            x="30"
            y="170"
            fontSize="16"
            fontWeight="500"
            fill="#cccccc"
          >
            Profit & Loss:
          </SvgText>
          <SvgText
            x="30"
            y="195"
            fontSize="24"
            fontWeight="bold"
            fill={pnlColor}
          >
            ${position.pnl.toFixed(4)}
          </SvgText>
          
          {/* Additional Details */}
          {position.price && (
            <SvgText
              x="30"
              y="225"
              fontSize="14"
              fontWeight="500"
              fill="#cccccc"
            >
              Entry Price: ${position.price.toFixed(2)}
            </SvgText>
          )}
          
          {position.size && (
            <SvgText
              x="30"
              y="245"
              fontSize="14"
              fontWeight="500"
              fill="#cccccc"
            >
              Size: {position.size.toFixed(6)}
            </SvgText>
          )}
          
          {/* Timestamp */}
          {position.timestamp && (
            <SvgText
              x="30"
              y="265"
              fontSize="12"
              fontWeight="400"
              fill="#888888"
            >
              {new Date(position.timestamp).toLocaleString()}
            </SvgText>
          )}
          
          {/* Decorative Elements */}
          <Rect
            x={width - 100}
            y="90"
            width="70"
            height="70"
            fill={isProfit ? '#4CAF50' : '#F44336'}
            rx="35"
            ry="35"
            opacity="0.1"
          />
          
          <SvgText
            x={width - 65}
            y="135"
            fontSize="32"
            fontWeight="bold"
            fill={isProfit ? '#4CAF50' : '#F44336'}
            textAnchor="middle"
          >
            {isProfit ? '🚀' : '📉'}
          </SvgText>
          
          {/* Status Text */}
          <SvgText
            x={width - 65}
            y="155"
            fontSize="12"
            fontWeight="600"
            fill={isProfit ? '#4CAF50' : '#F44336'}
            textAnchor="middle"
          >
            {isProfit ? 'PROFIT' : 'LOSS'}
          </SvgText>
          
          {/* Footer */}
          <SvgText
            x={width / 2}
            y={height - 15}
            fontSize="12"
            fontWeight="400"
            fill="#666666"
            textAnchor="middle"
          >
            Generated by Hyperliquid Trading App
          </SvgText>
        </G>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    overflow: 'hidden',
  },
});

export default ShareImageGenerator;
