export interface OrderBookEntry {
  price: number;
  size: number;
  total: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

export interface OrderBookServiceEvents {
  'open': () => void;
  'close': () => void;
  'error': (error: Error) => void;
  'orderBookUpdate': (orderBook: OrderBook) => void;
  'fallbackToPolling': () => void;
}
