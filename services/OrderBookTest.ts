import { orderBookServiceFixed } from './OrderBookServiceFixed';

/**
 * Test function to verify the order book service works
 */
export const testOrderBookService = async () => {
  console.log('Testing OrderBook Service...');
  
  try {
    // Test REST API fallback
    console.log('Testing REST API fallback...');
    const orderBook = await orderBookServiceFixed.fetchOrderBookFromAPI('BTC-PERP');
    console.log('REST API test successful:', orderBook);
    
    // Test WebSocket connection
    console.log('Testing WebSocket connection...');
    await orderBookServiceFixed.connect();
    console.log('WebSocket connection test successful');
    
    // Test subscription
    console.log('Testing WebSocket subscription...');
    await orderBookServiceFixed.subscribeToOrderBook('BTC-PERP');
    console.log('WebSocket subscription test successful');
    
    // Cleanup
    orderBookServiceFixed.disconnect();
    console.log('All tests completed successfully');
    
  } catch (error) {
    console.error('Test failed:', error);
  }
};

// Export for use in components
export default testOrderBookService;
