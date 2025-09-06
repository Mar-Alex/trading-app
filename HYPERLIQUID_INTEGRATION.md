# Hyperliquid DEX Integration

This document outlines the implementation of the Hyperliquid DEX integration for the Expo React Native application.

## Overview

The application now includes a comprehensive user interface for interacting with the Hyperliquid decentralized exchange, featuring:

- **Wallet Info Screen**: Displays user account balances, open positions, and open orders
- **Trading Screen**: Placeholder for future trading functionalities
- **Bottom Tab Navigation**: Seamless navigation between screens
- **Privy Wallet Integration**: Secure wallet connection and management

## Current Implementation Status

### ✅ Completed Features
- Bottom tab navigation between Wallet Info and Trading screens
- Professional UI design with mock data display
- Pull-to-refresh functionality
- Error handling and loading states
- Logout functionality

### 🔄 Mock Data Implementation
Currently using mock data for testing purposes:
- **Mock Wallet Address**: `0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996`
- **Mock Balances**: USDC, ETH, BTC with realistic values
- **Mock Positions**: BTC-PERP, ETH-PERP, SOL-PERP with PnL
- **Mock Orders**: Sample buy/sell orders

### 🚧 Pending Integration
- Real Hyperliquid SDK integration (currently using mock data)
- Live API calls to fetch actual account data
- Real-time market data

## Implementation Details

### 1. Dependencies Added

```json
{
  "hyperliquid": "^1.7.6",
  "@react-navigation/bottom-tabs": "^7.4.6"
}
```

### 2. Core Components

#### WalletInfoScreen (`components/WalletInfoScreen.tsx`)
- **Purpose**: Main screen for displaying user's Hyperliquid account data
- **Features**:
  - Mock balance display (USDC, ETH, BTC)
  - Mock positions with PnL tracking
  - Mock open orders
  - Pull-to-refresh functionality
  - Error handling and loading states
  - Logout functionality
  - **Note**: Currently using mock data for testing

#### TradingScreen (`components/TradingScreen.tsx`)
- **Purpose**: Placeholder for future trading interface
- **Features**:
  - Professional UI design
  - Feature roadmap display
  - Mock wallet connection status
  - Foundation for advanced trading features

#### MainNavigator (`components/MainNavigator.tsx`)
- **Purpose**: Bottom tab navigation between screens
- **Features**:
  - Custom tab icons
  - Smooth navigation transitions
  - Professional styling
  - **Note**: Uses Expo Router's built-in NavigationContainer

### 3. Mock Data Structure

#### Balances
```typescript
const mockBalances: Balance[] = [
  { coin: 'USDC', free: '1250.50', total: '1250.50' },
  { coin: 'ETH', free: '2.5', total: '2.5' },
  { coin: 'BTC', free: '0.15', total: '0.15' },
];
```

#### Positions
```typescript
const mockPositions: Position[] = [
  {
    coin: 'BTC-PERP',
    size: '0.5',
    entryPx: '45000',
    unrealizedPnl: '1250.75',
    side: 'long',
  },
  // ... more positions
];
```

#### Orders
```typescript
const mockOrders: Order[] = [
  {
    coin: 'BTC-PERP',
    side: 'buy',
    sz: '0.1',
    limitPx: '44000',
    oid: 12345,
  },
  // ... more orders
];
```

### 4. UI/UX Features

#### Professional Design
- Clean, modern interface with card-based layouts
- Color-coded indicators for positions (green/red)
- Responsive design with proper spacing
- Loading states and error handling
- Mock data indicators

#### User Experience
- Pull-to-refresh for data updates
- Clear section organization
- Intuitive navigation
- Mock wallet address display with truncation

### 5. Security & Authentication

#### Privy Integration
- Secure wallet connection through Privy
- Embedded Ethereum wallet support
- Automatic logout functionality
- Session management

## File Structure

```
components/
├── WalletInfoScreen.tsx    # Main wallet data display (mock data)
├── TradingScreen.tsx       # Trading interface placeholder
├── MainNavigator.tsx       # Bottom tab navigation
├── HyperliquidTest.tsx     # SDK test component
├── LoginScreen.tsx         # Existing login component
└── UserScreen.tsx          # Original user screen (replaced)

app/
├── _layout.tsx             # Root layout with Privy provider
└── index.tsx               # Main entry point with navigation logic
```

## Usage

1. **Login**: Users authenticate through the existing Privy login system
2. **Mock Wallet**: Uses predefined mock wallet address for testing
3. **Navigation**: Use bottom tabs to switch between Wallet Info and Trading screens
4. **Data Refresh**: Pull down on the Wallet Info screen to refresh mock data
5. **Logout**: Use the logout button to sign out

## Future Enhancements

### Real API Integration
- Replace mock data with actual Hyperliquid SDK calls
- Implement real-time data fetching
- Add proper error handling for API failures
- Implement WebSocket connections for live updates

### Trading Interface
- Real-time market data integration
- Order placement and management
- Advanced charting and analysis
- Position sizing & risk management
- Portfolio performance tracking

### Additional Features
- Price alerts and notifications
- Transaction history
- Advanced order types
- Social trading features
- Mobile-optimized trading experience

## Technical Notes

### Error Handling
- Network request failures
- Invalid wallet addresses
- API rate limiting
- Data parsing errors

### Performance
- Efficient data fetching
- Optimized re-renders
- Memory management
- Background data updates

### Compatibility
- iOS and Android support
- Expo SDK 53 compatibility
- React Native 0.79.2
- TypeScript support

## Development Commands

```bash
# Start development server
npx expo start --lan

# Run on iOS simulator
npx expo run:ios

# Run on Android emulator
npx expo run:android

# Install dependencies
yarn install
```

## Troubleshooting

### Common Issues

#### 1. Navigation Container Error
**Error**: "Looks like you have nested a 'NavigationContainer' inside another"
**Solution**: The `MainNavigator` component should NOT include a `NavigationContainer` wrapper since Expo Router already provides one at the root level.

#### 2. Hyperliquid SDK Issues
**Error**: "hyperliquid.getAccountInfo is not a function"
**Solution**: Currently using mock data. For real integration, ensure proper SDK initialization and API calls.

#### 3. Wallet not connecting
**Solution**: Ensure Privy configuration is correct in `app.json`

#### 4. Data not loading
**Solution**: Currently using mock data. Check network connectivity for future real API integration.

#### 5. Navigation errors
**Solution**: Verify React Navigation dependencies are properly installed

#### 6. Build errors
**Solution**: Clear Metro cache with `npx expo start --clear`

### Debug Mode
Enable debug logging by adding console.log statements in the data fetching functions to troubleshoot API integration issues.

### Testing SDK Integration
Use the `HyperliquidTest` component to verify the Hyperliquid SDK is working correctly:

```typescript
import { HyperliquidTest } from './components/HyperliquidTest';

// Add to your screen for testing
<HyperliquidTest />
```

### Known Warnings
- `@noble/hashes` warnings are common and don't affect functionality
- These are related to crypto libraries and can be safely ignored

### Mock Data Notes
- Current implementation uses realistic mock data for UI testing
- Mock wallet address: `0xeAE7A8A8a1DFAA18e835798800f39fD5B183c996`
- All data is static and refreshed on pull-to-refresh
- Ready for real API integration when SDK issues are resolved
