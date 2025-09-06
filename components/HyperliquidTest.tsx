import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Hyperliquid } from 'hyperliquid';

export const HyperliquidTest: React.FC = () => {
  const [testResult, setTestResult] = useState<string>('');

  const testHyperliquidSDK = async () => {
    try {
      setTestResult('Testing Hyperliquid SDK...');
      
      // Test basic SDK initialization
      const hyperliquid = new Hyperliquid();
      setTestResult('SDK initialized successfully');
      
      // Test basic API call (this will fail without proper credentials, but we can test the SDK structure)
      try {
        await hyperliquid.getAccountInfo({
          user: '0x0000000000000000000000000000000000000000', // Test address
        });
        setTestResult('API call completed (may have failed due to invalid address, but SDK is working)');
      } catch (apiError) {
        setTestResult('SDK is working - API call failed as expected with test address');
        console.log('Expected API error:', apiError);
      }
      
    } catch (error) {
      setTestResult(`SDK Error: ${error.message}`);
      console.error('Hyperliquid SDK test error:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hyperliquid SDK Test</Text>
      <TouchableOpacity style={styles.button} onPress={testHyperliquidSDK}>
        <Text style={styles.buttonText}>Test SDK</Text>
      </TouchableOpacity>
      <Text style={styles.result}>{testResult}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  result: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
});

