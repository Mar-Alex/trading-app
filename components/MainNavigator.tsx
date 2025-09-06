import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { WalletInfoScreen } from './WalletInfoScreen';
import { TradingScreen } from './TradingScreen';
import { HistoryScreen } from './HistoryScreen';
import OrderBookScreen from './OrderBookScreen';
import { Text, View } from 'react-native';
import { Colors } from '../constants/Colors';

const Tab = createBottomTabNavigator();

// Simple icon components for the tabs
const WalletIcon = ({ focused }: { focused: boolean }) => (
  <View style={{ alignItems: 'center', width: '100%', justifyContent: 'center', height: 60 }}>
    <Text style={{ fontSize: 18, color: focused ? Colors.ui.highlight : Colors.text.secondary }}>💰</Text>
    <Text 
      numberOfLines={1}
      style={{ 
        fontSize: 8, 
        color: focused ? Colors.ui.highlight : Colors.text.secondary, 
        marginTop: 1, 
        textAlign: 'center',
        lineHeight: 9,
        includeFontPadding: false,
        textAlignVertical: 'center',
        flexShrink: 1
      }}>
      Wallet
    </Text>
  </View>
);

const TradingIcon = ({ focused }: { focused: boolean }) => (
  <View style={{ alignItems: 'center', width: '100%', justifyContent: 'center', height: 60 }}>
    <Text style={{ fontSize: 18, color: focused ? Colors.ui.highlight : Colors.text.secondary }}>📈</Text>
    <Text 
      numberOfLines={1}
      style={{ 
        fontSize: 8, 
        color: focused ? Colors.ui.highlight : Colors.text.secondary, 
        marginTop: 1, 
        textAlign: 'center',
        lineHeight: 9,
        includeFontPadding: false,
        textAlignVertical: 'center',
        flexShrink: 1
      }}>
      Trade
    </Text>
  </View>
);

const HistoryIcon = ({ focused }: { focused: boolean }) => (
  <View style={{ alignItems: 'center', width: '100%', justifyContent: 'center', height: 60 }}>
    <Text style={{ fontSize: 18, color: focused ? Colors.ui.highlight : Colors.text.secondary }}>📋</Text>
    <Text 
      numberOfLines={1}
      style={{ 
        fontSize: 8, 
        color: focused ? Colors.ui.highlight : Colors.text.secondary, 
        marginTop: 1, 
        textAlign: 'center',
        lineHeight: 9,
        includeFontPadding: false,
        textAlignVertical: 'center',
        flexShrink: 1
      }}>
      History
    </Text>
  </View>
);

const OrderBookIcon = ({ focused }: { focused: boolean }) => (
  <View style={{ alignItems: 'center', width: '100%', justifyContent: 'center', height: 60 }}>
    <Text style={{ fontSize: 18, color: focused ? Colors.ui.highlight : Colors.text.secondary }}>📊</Text>
    <Text 
      numberOfLines={1}
      style={{ 
        fontSize: 8, 
        color: focused ? Colors.ui.highlight : Colors.text.secondary, 
        marginTop: 1, 
        textAlign: 'center',
        lineHeight: 9,
        includeFontPadding: false,
        textAlignVertical: 'center',
        flexShrink: 1
      }}>
      OrderBook
    </Text>
  </View>
);

export const MainNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.background.secondary,
          borderTopWidth: 1,
          borderTopColor: Colors.ui.border,
          paddingBottom: 5,
          paddingTop: 5,
          height: 70, // Increased height to accommodate text
        },
        tabBarActiveTintColor: Colors.ui.highlight,
        tabBarInactiveTintColor: Colors.text.secondary,
        tabBarShowLabel: false, // Hide default labels to avoid duplicates
      }}
    >
      <Tab.Screen
        name="WalletInfo"
        component={WalletInfoScreen}
        options={{
          title: 'Wallet',
          tabBarIcon: ({ focused }) => <WalletIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Trading"
        component={TradingScreen}
        options={{
          title: 'Trading',
          tabBarIcon: ({ focused }) => <TradingIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: 'History',
          tabBarIcon: ({ focused }) => <HistoryIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="OrderBook"
        component={OrderBookScreen}
        options={{
          title: 'OrderBook',
          tabBarIcon: ({ focused }) => <OrderBookIcon focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};
