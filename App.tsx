import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
  const androidClientId = Constants.expoConfig?.extra?.googleAndroidClientId;

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'googleauthapp',
  });

  console.log('Redirect URI:', redirectUri);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: webClientId,
    androidClientId: androidClientId,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken;
      if (idToken) {
        handleGoogleLogin(idToken);
      } else {
        Alert.alert('Erreur', 'idToken manquant');
        setLoading(false);
      }
    } else if (response?.type === 'error') {
      Alert.alert('Erreur', response.error?.message || 'Connexion annulée');
      setLoading(false);
    }
  }, [response]);

  const handleGoogleLogin = async (idToken: string) => {
    setLoading(true);
    try {
      // Pour émulateur Android : 10.0.2.2
      // Pour téléphone physique : utilise l'IP de ton ordinateur
      const apiUrl = 'http://192.168.1.77:8000/api/auth/google';
      
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: idToken }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setUser(data.user);
        Alert.alert('Succès', `Bienvenue ${data.user?.name || data.user?.email}`);
      } else {
        Alert.alert('Erreur', data.message || 'Échec de l\'authentification');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de contacter le serveur');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#4285F4" />
          <Text style={styles.loadingText}>Connexion en cours...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
            </Text>
          </View>
          <Text style={styles.welcomeText}>Bienvenue !</Text>
          <Text style={styles.userName}>{user.name || user.email}</Text>
          <TouchableOpacity style={styles.logoutButton} onPress={() => setUser(null)}>
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.centerContent}>
        <Text style={styles.title}>Google Auth App</Text>
        <Text style={styles.subtitle}>Authentification avec Google</Text>
        
        <TouchableOpacity
          style={[styles.googleButton, (!request) && { opacity: 0.6 }]}
          onPress={() => promptAsync()}
          disabled={!request}
        >
          <Text style={styles.googleButtonText}>Continuer avec Google</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#4285F4', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 48, textAlign: 'center' },
  googleButton: { backgroundColor: '#4285F4', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 8, alignItems: 'center', minWidth: 200 },
  googleButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  loadingText: { marginTop: 16, fontSize: 14, color: '#666' },
  welcomeText: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  userName: { fontSize: 18, color: '#666', marginBottom: 32 },
  logoutButton: { paddingVertical: 12, paddingHorizontal: 24, backgroundColor: '#f0f0f0', borderRadius: 8 },
  logoutText: { color: '#4285F4', fontSize: 14, fontWeight: '600' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#4285F4', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  avatarText: { fontSize: 36, fontWeight: 'bold', color: '#fff' },
});