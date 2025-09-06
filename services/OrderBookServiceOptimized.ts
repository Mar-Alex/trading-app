import { OrderBook, OrderBookEntry } from '../types/OrderBook';

export interface OrderBookServiceConfig {
  wsUrl?: string;
  reconnectAttempts?: number;
  reconnectDelay?: number;
  updateThrottleMs?: number; // Throttle updates to prevent excessive re-renders
  batchUpdates?: boolean; // Batch multiple updates together
}

export class OrderBookServiceOptimized {
  private wsUrl: string;
  private ws: WebSocket | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 2000;
  private updateThrottleMs: number = 100; // Throttle updates to 100ms
  private batchUpdates: boolean = true;
  private isConnecting: boolean = false;
  private isConnected: boolean = false;
  private manualDisconnect: boolean = false;
  private currentAsset: string | null = null;
  private eventHandlers: Map<string, Set<Function>> = new Map();
  private lastOrderBookData: OrderBook | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private subscribedAssets: Set<string> = new Set();
  
  // Performance optimization properties
  private updateThrottleTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingUpdates: OrderBook[] = [];
  private lastUpdateTime: number = 0;

  constructor(config: OrderBookServiceConfig = {}) {
    this.wsUrl = config.wsUrl || 'wss://api.hyperliquid.xyz/ws';
    this.maxReconnectAttempts = config.reconnectAttempts || 5;
    this.reconnectDelay = config.reconnectDelay || 2000;
    this.updateThrottleMs = config.updateThrottleMs || 100;
    this.batchUpdates = config.batchUpdates !== false;
  }

  /**
   * Connect to WebSocket for real-time order book updates
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      return Promise.resolve();
    }

    if (this.isConnecting) {
      return Promise.reject(new Error('Already connecting'));
    }

    this.manualDisconnect = false;
    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        console.log('Connecting to Hyperliquid WebSocket:', this.wsUrl);
        
        this.ws = new WebSocket(this.wsUrl);
        
        const connectionTimeout = setTimeout(() => {
          if (this.isConnecting) {
            console.log('WebSocket connection timeout');
            this.isConnecting = false;
            if (this.ws) {
              this.ws.close();
            }
            reject(new Error('Connection timeout'));
          }
        }, 10000);

        this.ws.onopen = () => {
          console.log('OrderBook WebSocket connected to:', this.wsUrl);
          clearTimeout(connectionTimeout);
          this.isConnected = true;
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          this.emit('open');
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.handleWebSocketMessage(message);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('OrderBook WebSocket error:', error);
          clearTimeout(connectionTimeout);
          this.emit('error', error);
          if (!this.isConnected) {
            this.isConnecting = false;
            reject(error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('OrderBook WebSocket disconnected:', event.code, event.reason);
          clearTimeout(connectionTimeout);
          this.isConnected = false;
          this.isConnecting = false;
          this.stopHeartbeat();
          this.emit('close');
          
          if (!this.manualDisconnect) {
            this.scheduleReconnect();
          }
        };

      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Subscribe to order book updates for a specific asset
   */
  async subscribeToOrderBook(asset: string): Promise<void> {
    if (!this.isConnected || !this.ws) {
      throw new Error('WebSocket is not connected');
    }

    this.currentAsset = asset;
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const convertedAsset = asset.replace('-PERP', '');
    
    const subscribeMessage = {
      method: 'subscribe',
      subscription: {
        type: 'l2Book',
        coin: convertedAsset
      }
    };

    try {
      console.log('Sending subscription message:', subscribeMessage);
      this.ws.send(JSON.stringify(subscribeMessage));
      this.subscribedAssets.add(asset);
      console.log(`Subscribed to order book for ${asset} (converted to ${convertedAsset})`);
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (error) {
      console.error('Failed to subscribe to order book:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from order book updates
   */
  async unsubscribeFromOrderBook(asset: string): Promise<void> {
    if (!this.isConnected || !this.ws) {
      return;
    }

    if (!this.subscribedAssets.has(asset)) {
      console.log(`Not subscribed to ${asset}, skipping unsubscribe`);
      return;
    }

    const convertedAsset = asset.replace('-PERP', '');

    const unsubscribeMessage = {
      method: 'unsubscribe',
      subscription: {
        type: 'l2Book',
        coin: convertedAsset
      }
    };

    try {
      this.ws.send(JSON.stringify(unsubscribeMessage));
      this.subscribedAssets.delete(asset);
      console.log('Unsubscribed from order book for:', asset, `(converted to ${convertedAsset})`);
    } catch (error) {
      console.error('Failed to unsubscribe from order book:', error);
    }
  }

  /**
   * Start heartbeat to keep WebSocket connection alive
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          const pingMessage = { method: 'ping' };
          this.ws.send(JSON.stringify(pingMessage));
          console.log('Sent heartbeat ping');
        } catch (error) {
          console.error('Error sending heartbeat:', error);
        }
      }
    }, 30000);
  }

  /**
   * Stop heartbeat
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Schedule reconnection with exponential backoff
   */
  private scheduleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && !this.manualDisconnect) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      console.log(`Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);
      
      this.reconnectTimeout = setTimeout(() => {
        this.connect().then(() => {
          if (this.currentAsset) {
            this.subscribeToOrderBook(this.currentAsset).catch(error => {
              console.error('Failed to re-subscribe to order book:', error);
            });
          }
        }).catch(error => {
          console.error('Reconnection failed:', error);
        });
      }, delay);
    } else {
      console.log('Max reconnection attempts reached');
      this.emit('maxReconnectAttemptsReached');
    }
  }

  /**
   * Handle WebSocket messages with throttling and batching
   */
  private handleWebSocketMessage(message: any): void {
    try {
      console.log('Received WebSocket message:', JSON.stringify(message, null, 2));
      
      if (message.channel === 'error') {
        console.error('WebSocket error from server:', message.data);
        this.emit('error', new Error(message.data));
        return;
      }
      
      if (message.channel === 'subscription' && message.data) {
        console.log('Subscription confirmed:', message.data);
        return;
      }
      
      if (message.channel === 'l2Book' && message.data) {
        const currentAssetConverted = this.currentAsset?.replace('-PERP', '');
        if (message.data.coin === currentAssetConverted) {
          const orderBook = this.processOrderBookData(message.data);
          this.handleOrderBookUpdate(orderBook);
        }
      } else if (message.channel === 'pong') {
        console.log('Received pong from server');
      } else if (message.channel === 'post') {
        console.log('Received post response:', message);
      } else {
        console.log('Unhandled message type:', message);
      }
    } catch (error) {
      console.error('Error handling WebSocket message:', error);
    }
  }

  /**
   * Handle order book updates with throttling and batching for performance
   */
  private handleOrderBookUpdate(orderBook: OrderBook): void {
    this.lastOrderBookData = orderBook;
    
    if (this.batchUpdates) {
      // Add to pending updates
      this.pendingUpdates.push(orderBook);
      
      // Clear existing throttle timer
      if (this.updateThrottleTimer) {
        clearTimeout(this.updateThrottleTimer);
      }
      
      // Set new throttle timer
      this.updateThrottleTimer = setTimeout(() => {
        this.flushPendingUpdates();
      }, this.updateThrottleMs);
    } else {
      // Emit immediately without throttling
      this.emit('orderBookUpdate', orderBook);
    }
  }

  /**
   * Flush pending updates (send only the latest update)
   */
  private flushPendingUpdates(): void {
    if (this.pendingUpdates.length > 0) {
      // Only emit the latest update to avoid overwhelming the UI
      const latestUpdate = this.pendingUpdates[this.pendingUpdates.length - 1];
      this.pendingUpdates = []; // Clear pending updates
      this.emit('orderBookUpdate', latestUpdate);
    }
    this.updateThrottleTimer = null;
  }

  /**
   * Process raw order book data into our format with optimizations
   */
  private processOrderBookData(data: any): OrderBook {
    try {
      console.log('Processing order book data:', data);
      
      if (!data || !data.levels || !Array.isArray(data.levels) || data.levels.length < 2) {
        throw new Error('Invalid order book data format');
      }

      const bids: OrderBookEntry[] = [];
      const asks: OrderBookEntry[] = [];

      // Process bids with optimized loops
      if (data.levels[0] && Array.isArray(data.levels[0])) {
        let total = 0;
        for (let i = 0; i < data.levels[0].length; i++) {
          const bid = data.levels[0][i];
          if (bid && typeof bid === 'object' && bid.px !== undefined && bid.sz !== undefined) {
            const price = parseFloat(bid.px);
            const size = parseFloat(bid.sz);
            if (!isNaN(price) && !isNaN(size)) {
              total += size;
              bids.push({ price, size, total });
            }
          }
        }
      }

      // Process asks with optimized loops
      if (data.levels[1] && Array.isArray(data.levels[1])) {
        let total = 0;
        for (let i = 0; i < data.levels[1].length; i++) {
          const ask = data.levels[1][i];
          if (ask && typeof ask === 'object' && ask.px !== undefined && ask.sz !== undefined) {
            const price = parseFloat(ask.px);
            const size = parseFloat(ask.sz);
            if (!isNaN(price) && !isNaN(size)) {
              total += size;
              asks.push({ price, size, total });
            }
          }
        }
      }

      // Sort both in descending order (highest price first)
      bids.sort((a, b) => b.price - a.price);
      asks.sort((a, b) => b.price - a.price);

      // Limit to top 20 entries for performance
      const topBids = bids.slice(0, 20);
      const topAsks = asks.slice(0, 20);

      console.log(`Processed order book: ${topBids.length} bids, ${topAsks.length} asks`);

      return { bids: topBids, asks: topAsks };
    } catch (error) {
      console.error('Error processing order book data:', error);
      throw error;
    }
  }

  /**
   * Fetch order book data via REST API (fallback method)
   */
  async fetchOrderBookFromAPI(asset: string): Promise<OrderBook> {
    try {
      console.log('Fetching order book from REST API for:', asset);
      
      const convertedAsset = asset.replace('-PERP', '');
      
      const response = await fetch('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'l2Book',
          coin: convertedAsset,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('REST API response:', data);
      
      const wrappedData = {
        coin: convertedAsset,
        levels: data
      };
      
      return this.processOrderBookData(wrappedData);
    } catch (error) {
      console.error('Error fetching order book from API:', error);
      throw error;
    }
  }

  /**
   * Start REST API polling as fallback
   */
  startPolling(asset: string): void {
    this.currentAsset = asset;
    
    const poll = async () => {
      try {
        const orderBook = await this.fetchOrderBookFromAPI(asset);
        this.handleOrderBookUpdate(orderBook);
      } catch (error) {
        console.error('Error polling order book:', error);
        this.emit('error', error);
      }
    };

    poll();
    this.heartbeatInterval = setInterval(poll, 5000);
  }

  /**
   * Event handling methods
   */
  on(event: string, handler: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
  }

  removeListener(event: string, handler: Function): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  private emit(event: string, data?: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error('Error in event handler:', error);
        }
      });
    }
  }

  /**
   * Utility methods
   */
  isWebSocketConnected(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }

  getLastOrderBookData(): OrderBook | null {
    return this.lastOrderBookData;
  }

  getCurrentAsset(): string | null {
    return this.currentAsset;
  }

  /**
   * Performance optimization methods
   */
  setUpdateThrottle(ms: number): void {
    this.updateThrottleMs = ms;
  }

  setBatchUpdates(enabled: boolean): void {
    this.batchUpdates = enabled;
  }

  /**
   * Cleanup and disconnect
   */
  disconnect(): void {
    this.manualDisconnect = true;
    this.stopHeartbeat();
    
    if (this.updateThrottleTimer) {
      clearTimeout(this.updateThrottleTimer);
      this.updateThrottleTimer = null;
    }
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.isConnected = false;
    this.isConnecting = false;
    this.currentAsset = null;
    this.subscribedAssets.clear();
    this.pendingUpdates = [];
    this.eventHandlers.clear();
  }
}

// Export singleton instance
export const orderBookServiceOptimized = new OrderBookServiceOptimized({
  updateThrottleMs: 100, // Throttle updates to 100ms
  batchUpdates: true,    // Enable update batching
});
