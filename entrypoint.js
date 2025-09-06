// entrypoint.js

// Import required polyfills first
// IMPORTANT: These polyfills must be installed in this order
import "react-native-get-random-values";
import "@ethersproject/shims";
import { Buffer } from "buffer";
global.Buffer = Buffer;

// React Native WebSocket setup - Patch BEFORE any SDK imports
// This is critical - we need to patch the environment before Hyperliquid SDK loads

// 1. Ensure WebSocket is available globally
if (typeof global !== 'undefined' && !global.WebSocket) {
  global.WebSocket = WebSocket;
}

// 2. Patch environment detection for React Native
if (typeof global !== 'undefined' && global.navigator && global.navigator.product === 'ReactNative') {
  // React Native has window but no document
  if (typeof window !== 'undefined' && !window.document) {
    Object.defineProperty(window, 'document', {
      value: {},
      writable: false,
      configurable: false
    });
  }
  
  // Override environment detection
  if (typeof global !== 'undefined') {
    // @ts-ignore - We need to override process for React Native compatibility
    global.process = global.process || {};
    // @ts-ignore - We need to override versions for React Native compatibility
    global.process.versions = global.process.versions || {};
    // @ts-ignore - We need to override node version for React Native compatibility
    global.process.versions.node = null; // Make it not look like Node.js
  }
}

// 3. CRITICAL: Patch the environment object BEFORE the SDK loads
// This ensures the SDK uses our WebSocket wrapper from the start
const patchEnvironmentBeforeSDK = () => {
  // Override the environment object that the SDK will use
  if (typeof global !== 'undefined') {
    // Create a patched environment object
    const patchedEnvironment = {
      isBrowser: false, // Force it to not be browser
      isNode: true, // Force it to be Node.js so it tries to use 'ws'
      isWebWorker: false,
      isServiceWorker: false,
      
      hasNativeWebSocket: function() {
        return false; // Force SDK to use 'ws' package
      },
      
      supportsWebSocket: function() {
        return true; // We support WebSocket via our wrapper
      },
      
      supportsLocalStorage: function() {
        return false;
      },
      
      supportsCrypto: function() {
        return true;
      },
      
      getGlobalObject: function() {
        return global;
      }
    };
    
    // Store the patched environment globally
    global.__hyperliquidPatchedEnvironment = patchedEnvironment;
    
    console.log('Successfully patched environment before SDK load');
  }
};

patchEnvironmentBeforeSDK();

// 3. Create WebSocket wrapper that matches SDK expectations
const createWebSocketWrapper = () => {
  class WebSocketWrapper {
    constructor(url) {
      console.log('WebSocketWrapper: Constructor called with URL:', url);
      this.url = url;
      this.readyState = 0; // CONNECTING
      this.onopen = null;
      this.onmessage = null;
      this.onerror = null;
      this.onclose = null;
      
      // Connect automatically when constructed (like native WebSocket)
      console.log('WebSocketWrapper: Creating native WebSocket connection...');
      this.ws = new WebSocket(this.url);
      this.readyState = WebSocketWrapper.CONNECTING;
      
      this.ws.onopen = (event) => {
        console.log('WebSocketWrapper: Connection opened successfully');
        this.readyState = WebSocketWrapper.OPEN;
        console.log('WebSocketWrapper: readyState set to OPEN');
        if (this.onopen) this.onopen(event);
      };

      this.ws.onmessage = (event) => {
        if (this.onmessage) this.onmessage(event);
      };

      this.ws.onerror = (event) => {
        console.error('WebSocketWrapper: Connection error:', event);
        if (this.onerror) this.onerror(event);
      };

      this.ws.onclose = (event) => {
        console.log('WebSocketWrapper: Connection closed');
        this.readyState = WebSocketWrapper.CLOSED;
        if (this.onclose) this.onclose(event);
      };
    }

    // The SDK doesn't call connect() on our wrapper, it just uses it as a constructor
    // So we don't need a connect method - the connection happens in constructor
    // But we'll add it for compatibility
    connect() {
      return Promise.resolve(); // Already connected in constructor
    }

    send(data) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(data);
      } else {
        console.warn('WebSocket is not connected');
      }
    }

    close() {
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
    }

    // Add isConnected method that the SDK expects
    isConnected() {
      return this.readyState === WebSocketWrapper.OPEN && 
             this.ws && 
             this.ws.readyState === WebSocket.OPEN;
    }
  }

  // Add static constants
  WebSocketWrapper.CONNECTING = 0;
  WebSocketWrapper.OPEN = 1;
  WebSocketWrapper.CLOSING = 2;
  WebSocketWrapper.CLOSED = 3;

  return WebSocketWrapper;
};

// Create the WebSocket wrapper
const WebSocketWrapper = createWebSocketWrapper();

// 4. Replace the require function to return our WebSocket wrapper
const originalRequire = (globalThis || global).require;
if (originalRequire) {
  (globalThis || global).require = function(moduleName) {
    if (moduleName === 'ws') {
      console.log('Intercepted require("ws") - returning WebSocket wrapper');
      console.log('WebSocketWrapper constructor:', typeof WebSocketWrapper);
      return WebSocketWrapper;
    }
    return originalRequire(moduleName);
  };
}

// Also patch globalThis.require if it's different
if (globalThis && globalThis.require && globalThis.require !== originalRequire) {
  const globalThisOriginalRequire = globalThis.require;
  globalThis.require = function(moduleName) {
    if (moduleName === 'ws') {
      console.log('Intercepted globalThis require("ws") - returning WebSocket wrapper');
      return WebSocketWrapper;
    }
    return globalThisOriginalRequire(moduleName);
  };
}

// 5. Also patch global.require if it exists
if (typeof global !== 'undefined' && global.require) {
  const globalOriginalRequire = global.require;
  global.require = function(moduleName) {
    if (moduleName === 'ws') {
      console.log('Intercepted global require("ws") - returning WebSocket wrapper');
      return WebSocketWrapper;
    }
    return globalOriginalRequire(moduleName);
  };
}

// 6. Patch the environment module directly if it's already loaded
const patchEnvironmentModule = () => {
  try {
    // Try to patch the environment module if it's already loaded
    const environmentModule = require('hyperliquid/src/utils/environment');
    
    // Replace the entire environment object with our patched version
    if (global.__hyperliquidPatchedEnvironment) {
      Object.assign(environmentModule.environment, global.__hyperliquidPatchedEnvironment);
      console.log('Successfully replaced environment module with patched version');
    } else {
      // Fallback: patch individual methods
      environmentModule.environment.hasNativeWebSocket = function() {
        return false; // Force SDK to use 'ws' package
      };
      
      environmentModule.environment.supportsWebSocket = function() {
        return true; // We support WebSocket via our wrapper
      };
      
      Object.defineProperty(environmentModule.environment, 'isNode', {
        get: function() {
          return true; // Make SDK think it's Node.js
        }
      });
      
      console.log('Successfully patched environment module methods');
    }
  } catch (error) {
    // Environment module not loaded yet, that's fine
    console.log('Environment module not loaded yet, will patch later');
  }
};

// 6.5. Also patch the environment object directly if it exists globally
const patchGlobalEnvironment = () => {
  try {
    // Check if the environment object is available globally
    if (typeof global !== 'undefined' && global.hyperliquidEnvironment) {
      const env = global.hyperliquidEnvironment;
      
      env.hasNativeWebSocket = function() {
        return false; // Force SDK to use 'ws' package
      };
      
      env.supportsWebSocket = function() {
        return true; // We support WebSocket via our wrapper
      };
      
      Object.defineProperty(env, 'isNode', {
        get: function() {
          return true; // Make SDK think it's Node.js
        }
      });
      
      console.log('Successfully patched global environment object');
    }
  } catch (error) {
    console.log('Global environment object not found, skipping');
  }
};

// Apply environment patches
patchEnvironmentModule();
patchGlobalEnvironment();

// 7. Simple WebSocketClient patching - just ensure our wrapper is used
const patchWebSocketClient = () => {
  try {
    const connectionModule = require('hyperliquid/src/websocket/connection');
    
    if (connectionModule.WebSocketClient) {
      // Override the constructor to force use our WebSocket wrapper
      const originalConstructor = connectionModule.WebSocketClient;
      
      connectionModule.WebSocketClient = function(testnet, maxReconnectAttempts) {
        // Call original constructor
        const instance = new originalConstructor(testnet, maxReconnectAttempts);
        
        // Force use our WebSocket wrapper
        instance.WebSocketImpl = WebSocketWrapper;
        console.log('WebSocketClient: Forced use of our WebSocket wrapper');
        
        return instance;
      };
      
      // Copy prototype methods
      Object.setPrototypeOf(connectionModule.WebSocketClient, originalConstructor);
      Object.assign(connectionModule.WebSocketClient, originalConstructor);
      
      console.log('Successfully patched WebSocketClient to use our wrapper');
    }
  } catch (error) {
    console.log('WebSocketClient patching failed:', error.message);
  }
};

// Apply WebSocketClient patching
patchWebSocketClient();

console.log('Successfully set up WebSocket wrapper replacement in entrypoint');

// Then import the expo router
import "expo-router/entry";
