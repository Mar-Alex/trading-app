import { Button, Linking, Text, View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { LoginWithOAuthInput, useLoginWithOAuth, usePrivy } from "@privy-io/expo";
import { useLogin } from "@privy-io/expo/ui";
import { useLoginWithPasskey } from "@privy-io/expo/passkey";
import Constants from "expo-constants";
import { useState, useEffect } from "react";
import * as Application from "expo-application";
import { Colors } from "../constants/Colors";
import { useDefaultAddress } from "../contexts/DefaultAddressContext";

export default function LoginScreen() {
  const [error, setError] = useState("");
  const { loginWithPasskey } = useLoginWithPasskey({
    onError: (err) => {
      console.log(err);
      setError(JSON.stringify(err.message));
    },
  });
  const { login } = useLogin();
  const oauth = useLoginWithOAuth({
    onError: (err) => {
      console.log('OAuth Error:', err);
      console.log('OAuth Error Details:', JSON.stringify(err, null, 2));
      setError(`OAuth Error: ${err.message || 'Unknown error'}`);
    },
  });
  const { setUsingDefaultAddress, defaultWalletAddress, isUsingDefaultAddress } = useDefaultAddress();
  const { user, logout } = usePrivy();

  // Debug logging
  useEffect(() => {
    console.log("LoginScreen: Component mounted");
    console.log("LoginScreen: isUsingDefaultAddress:", isUsingDefaultAddress);
    
    return () => {
      console.log("LoginScreen: Component unmounting");
    };
  }, [isUsingDefaultAddress]);

  const handleUseDefaultAddress = () => {
    console.log("LoginScreen: handleUseDefaultAddress called - button was clicked");
    Alert.alert(
      "Use Default Address",
      `This will use the hardcoded wallet address:\n${defaultWalletAddress}\n\nThis is for testing purposes only.`,
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            console.log("LoginScreen: User clicked 'Cancel'");
          }
        },
        {
          text: "Use Default",
          onPress: () => {
            console.log("LoginScreen: User clicked 'Use Default' button");
            console.log("LoginScreen: Using default address:", defaultWalletAddress);
            setUsingDefaultAddress(true);
            console.log("LoginScreen: setUsingDefaultAddress(true) called");
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Welcome to Trading App</Text>
        <Text style={styles.subtitle}>Connect your wallet to get started</Text>
        
        {/* Show logout option if user is already logged in */}
        {user && (
          <View style={styles.loggedInContainer}>
            <Text style={styles.loggedInText}>
              Already logged in as: {user.linkedAccounts?.[0]?.address || 'Unknown'}
            </Text>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={() => {
                console.log("LoginScreen: Logging out user");
                logout();
              }}
            >
              <Text style={styles.logoutButtonText}>Logout & Start Fresh</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Main Login Options */}
      <View style={styles.loginOptions}>
        {/* Standard Privy Login Modal */}
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            login({ 
              loginMethods: ["email", "wallet", "google", "apple", "github", "discord"] 
            })
              .then((session) => {
                console.log("User logged in", session.user);
              })
              .catch((err) => {
                setError(JSON.stringify(err.error) as string);
              });
          }}
        >
          <Text style={styles.primaryButtonText}>Connect Wallet</Text>
        </TouchableOpacity>

        {/* Passkey Login */}
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() =>
            loginWithPasskey({
              relyingParty: Constants.expoConfig?.extra?.passkeyAssociatedDomain,
            })
          }
        >
          <Text style={styles.secondaryButtonText}>Login with Passkey</Text>
        </TouchableOpacity>

        {/* OAuth Providers */}
        <View style={styles.oauthContainer}>
          <Text style={styles.oauthTitle}>Or continue with:</Text>
          <View style={styles.oauthButtons}>
            {["google", "apple", "github", "discord"].map((provider) => (
              <TouchableOpacity
                key={provider}
                style={styles.oauthButton}
                disabled={oauth.state.status === "loading"}
                onPress={() => {
                  console.log(`Attempting ${provider} OAuth login`);
                  console.log('OAuth state:', oauth.state);
                  console.log('OAuth login function:', typeof oauth.login);
                  
                  try {
                    oauth.login({ provider } as LoginWithOAuthInput);
                  } catch (error) {
                    console.error('OAuth login error:', error);
                    Alert.alert('OAuth Error', `Failed to start ${provider} login: ${error.message}`);
                  }
                }}
              >
                <Text style={styles.oauthButtonText}>
                  {provider.charAt(0).toUpperCase() + provider.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.oauthNote}>
            OAuth login with social providers
          </Text>
        </View>

        {/* Default Address Button */}
        <View style={styles.defaultAddressContainer}>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>For Testing</Text>
            <View style={styles.dividerLine} />
          </View>
          
          <TouchableOpacity
            style={styles.defaultButton}
            onPress={handleUseDefaultAddress}
          >
            <Text style={styles.defaultButtonText}>Use Default Address</Text>
            <Text style={styles.defaultButtonSubtext}>
              {defaultWalletAddress.slice(0, 6)}...{defaultWalletAddress.slice(-4)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {/* Debug Info (only in development) */}
      {__DEV__ && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugTitle}>Debug Info:</Text>
          <Text style={styles.debugText}>
            App ID: {Constants.expoConfig?.extra?.privyAppId}
          </Text>
          <Text style={styles.debugText}>
            Client ID: {Constants.expoConfig?.extra?.privyClientId}
          </Text>
          <Text style={styles.debugText}>
            App Identifier: {Application.applicationId}
          </Text>
          <Text style={styles.debugText}>
            URL Scheme: {Application.applicationId === "host.exp.Exponent"
              ? "exp"
              : Constants.expoConfig?.scheme}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.primary,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 80,
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  loginOptions: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  primaryButton: {
    backgroundColor: Colors.ui.highlight,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  primaryButtonText: {
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: Colors.background.secondary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  secondaryButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '500',
  },
  oauthContainer: {
    marginTop: 20,
  },
  oauthTitle: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  oauthButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  oauthButton: {
    flex: 1,
    backgroundColor: Colors.background.tertiary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  oauthButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '500',
  },
  oauthButtonDisabled: {
    opacity: 0.5,
  },
  oauthButtonTextDisabled: {
    color: Colors.text.tertiary,
  },
  oauthNote: {
    fontSize: 12,
    color: Colors.text.tertiary,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  defaultAddressContainer: {
    marginTop: 40,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.ui.border,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 12,
    color: Colors.text.tertiary,
    fontWeight: '500',
  },
  defaultButton: {
    backgroundColor: Colors.background.tertiary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.ui.border,
    borderStyle: 'dashed',
  },
  defaultButtonText: {
    color: Colors.text.secondary,
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  defaultButtonSubtext: {
    color: Colors.text.tertiary,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  errorContainer: {
    backgroundColor: Colors.trading.ask,
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: Colors.text.primary,
    fontSize: 14,
    textAlign: 'center',
  },
  debugContainer: {
    backgroundColor: Colors.background.secondary,
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  debugTitle: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  debugText: {
    color: Colors.text.tertiary,
    fontSize: 10,
    marginBottom: 2,
  },
  loggedInContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: Colors.background.secondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.ui.border,
  },
  loggedInText: {
    color: Colors.text.secondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  logoutButton: {
    backgroundColor: Colors.trading.ask,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
