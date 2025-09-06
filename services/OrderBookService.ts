import { OrderBook, OrderBookEntry } from '../types/OrderBook';

export interface OrderBookServiceConfig {
  wsUrl?: string;
  reconnectAttempts?: number;
  reconnectDelay?: number;
}

export class OrderBookService {
  private wsUrl: string;
  private ws: WebSocket | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;
  private isConnecting: boolean = false;
  private isConnected: boolean = false;
  private manualDisconnect: boolean = false;
  private currentAsset: string | null = null;
  private eventHandlers: Map<string, Set<Function>> = new Map();
  private lastOrderBookData: OrderBook | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor(config: OrderBookServiceConfig = {}) {
    this.wsUrl = config.wsUrl || 'wss://api.hyperliquid.xyz/ws';
    this.maxReconnectAttempts = config.reconnectAttempts || 5;
    this.reconnectDelay = config.reconnectDelay || 1000;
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

        this.ws.onopen = () => {
          console.log('OrderBook WebSocket connected to:', this.wsUrl);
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
          this.emit('error', error);
          if (!this.isConnected) {
            this.isConnecting = false;
            reject(error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('OrderBook WebSocket disconnected:', event.code, event.reason);
          this.isConnected = false;
          this.isConnecting = false;
          this.stopHeartbeat();
          this.emit('close');
          
          if (!this.manualDisconnect) {
            this.attemptReconnect();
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
    
    // Hyperliquid WebSocket subscription format - try different formats
    const subscribeMessage = {
      method: 'subscribe',
      subscription: {
        type: 'l2Book',
        coin: asset
      }
    };

    try {
      console.log('Sending subscription message:', subscribeMessage);
      this.ws.send(JSON.stringify(subscribeMessage));
      console.log('Subscribed to order book for:', asset);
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

    const unsubscribeMessage = {
      method: 'unsubscribe',
      subscription: {
        type: 'l2Book',
        coin: asset
      }
    };

    try {
      this.ws.send(JSON.stringify(unsubscribeMessage));
      console.log('Unsubscribed from order book for:', asset);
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
      if (this.isConnected && this.ws) {
        try {
          // Send ping to keep connection alive
          this.ws.send(JSON.stringify({ method: 'ping' }));
        } catch (error) {
          console.error('Error sending heartbeat:', error);
        }
      }
    }, 30000); // Send ping every 30 seconds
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
   * Handle WebSocket messages
   */
  private handleWebSocketMessage(message: any): void {
    try {
      console.log('Received WebSocket message:', message);
      
      // Handle different message types
      if (message.channel === 'l2Book' && message.data) {
        const orderBook = this.processOrderBookData(message.data);
        this.lastOrderBookData = orderBook;
        this.emit('orderBookUpdate', orderBook);
      } else if (message.type === 'l2Book' && message.data) {
        // Alternative message format
        const orderBook = this.processOrderBookData(message.data);
        this.lastOrderBookData = orderBook;
        this.emit('orderBookUpdate', orderBook);
      } else if (message.method === 'pong') {
        // Handle pong response to our ping
        console.log('Received pong from server');
      } else {
        console.log('Unhandled message type:', message);
      }
    } catch (error) {
      console.error('Error handling WebSocket message:', error);
    }
  }

  /**
   * Process raw order book data into our format
   */
  private processOrderBookData(data: any): OrderBook {
    try {
      if (!data || !Array.isArray(data) || data.length < 2) {
        throw new Error('Invalid order book data format');
      }

      const bids: OrderBookEntry[] = [];
      const asks: OrderBookEntry[] = [];

      // Process bids (buy orders) - data[0] contains bids
      if (data[0] && Array.isArray(data[0])) {
        let total = 0;
        data[0].forEach((bid: any) => {
          if (bid && typeof bid === 'object' && bid.px !== undefined && bid.sz !== undefined) {
            const price = parseFloat(bid.px);
            const size = parseFloat(bid.sz);
            if (!isNaN(price) && !isNaN(size)) {
              total += size;
              bids.push({ price, size, total });
            }
          }
        });
      }

      // Process asks (sell orders) - data[1] contains asks
      if (data[1] && Array.isArray(data[1])) {
        let total = 0;
        data[1].forEach((ask: any) => {
          if (ask && typeof ask === 'object' && ask.px !== undefined && ask.sz !== undefined) {
            const price = parseFloat(ask.px);
            const size = parseFloat(ask.sz);
            if (!isNaN(price) && !isNaN(size)) {
              total += size;
              asks.push({ price, size, total });
            }
          }
        });
      }

      // Sort bids in descending order (highest price first)
      bids.sort((a, b) => b.price - a.price);
      
      // Sort asks in ascending order (lowest price first)
      asks.sort((a, b) => a.price - b.price);

      // Take top 20 entries for each side
      const topBids = bids.slice(0, 20);
      const topAsks = asks.slice(0, 20);

      return { bids: topBids, asks: topAsks };
    } catch (error) {
      console.error('Error processing order book data:', error);
      throw error;
    }
  }

  /**
   * Attempt to reconnect WebSocket
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && !this.manualDisconnect) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect().then(() => {
          // Re-subscribe to the current asset if we had one
          if (this.currentAsset) {
            this.subscribeToOrderBook(this.currentAsset).catch(error => {
              console.error('Failed to re-subscribe to order book:', error);
            });
          }
        }).catch(error => {
          console.error('Reconnection failed:', error);
        });
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.log('Max reconnection attempts reached');
      this.emit('maxReconnectAttemptsReached');
    }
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
   * Cleanup and disconnect
   */
  disconnect(): void {
    this.manualDisconnect = true;
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.isConnected = false;
    this.isConnecting = false;
    this.currentAsset = null;
    this.eventHandlers.clear();
  }
}

// Export singleton instance
export const orderBookService = new OrderBookService();
