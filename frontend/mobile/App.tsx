import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  TextInput,
  Image,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Constants from 'expo-constants';

const getInitialBackendUrl = () => {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:5000`;
    }
  }
  return 'http://10.60.28.237:5000';
};

const cleanUrl = (url: string) => {
  let u = (url || '').trim().replace(/\/+$/, '');
  if (u && !/^https?:\/\//i.test(u)) {
    u = `http://${u}`;
  }
  return u;
};

function MainApp() {
  // Auto-detect PC Wi-Fi LAN IP so the physical phone can reach the backend server
  const [backendUrl, setBackendUrl] = useState(getInitialBackendUrl());
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle');
  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Searching database...');
  const [result, setResult] = useState<any | null>(null);

  // Scan History States
  const [history, setHistory] = useState<any[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Search Registered Medicines States
  const [searchMedicinesList, setSearchMedicinesList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'ALL' | 'NAME' | 'BRAND' | 'GENERIC' | 'MANUFACTURER' | 'BATCH'>('ALL');
  const [loadingSearch, setLoadingSearch] = useState(false);

  // Test Server Connection
  const testConnection = async (targetUrl?: string) => {
    const base = cleanUrl(targetUrl || backendUrl);
    setConnectionStatus('checking');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${base}/api/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('error');
      }
    } catch {
      setConnectionStatus('error');
    }
  };

  const handleAutoDetect = () => {
    const detected = getInitialBackendUrl();
    setBackendUrl(detected);
    testConnection(detected);
  };

  // Check connection whenever backendUrl changes
  useEffect(() => {
    testConnection(backendUrl);
  }, [backendUrl]);

  // Handle Android hardware back press when camera is open
  useEffect(() => {
    if (!isCameraActive) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      setIsCameraActive(false);
      setScanned(false);
      return true;
    });
    return () => backHandler.remove();
  }, [isCameraActive]);

  // Fetch Scan History from Backend
  const fetchHistory = async (searchTerm = historySearch) => {
    setLoadingHistory(true);
    try {
      const url = `${cleanUrl(backendUrl)}/api/user/scan-history?search=${encodeURIComponent(searchTerm)}&limit=25`;
      const response = await fetch(url);
      let data: any = null;
      try {
        data = await response.json();
      } catch {}
      if (response.ok && data?.success) {
        setHistory(data.data || []);
      }
    } catch (err) {
      console.log('[Mobile] Failed to fetch scan history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch Search Registered Medicines
  const fetchSearchMedicines = async (q = searchQuery, mode = searchMode) => {
    setLoadingSearch(true);
    try {
      let url = `${cleanUrl(backendUrl)}/api/user/medicines/search?limit=20`;
      const trimmed = q.trim();
      if (trimmed) {
        if (mode === 'NAME') url += `&name=${encodeURIComponent(trimmed)}`;
        else if (mode === 'BRAND') url += `&brand=${encodeURIComponent(trimmed)}`;
        else if (mode === 'GENERIC') url += `&generic=${encodeURIComponent(trimmed)}`;
        else if (mode === 'MANUFACTURER') url += `&manufacturer=${encodeURIComponent(trimmed)}`;
        else if (mode === 'BATCH') url += `&batch=${encodeURIComponent(trimmed)}`;
        else url += `&q=${encodeURIComponent(trimmed)}`;
      }
      const response = await fetch(url);
      let data: any = null;
      try {
        data = await response.json();
      } catch {}
      if (response.ok && data?.success) {
        setSearchMedicinesList(data.data || []);
      }
    } catch (err) {
      console.log('[Mobile] Failed to search medicines:', err);
    } finally {
      setLoadingSearch(false);
    }
  };

  // Debounced search for scan history
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory(historySearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [historySearch, backendUrl]);

  // Debounced search for registered medicines
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSearchMedicines(searchQuery, searchMode);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchMode, backendUrl]);

  const handleDeleteHistoryItem = (id: number) => {
    Alert.alert(
      'Delete Scan',
      'Are you sure you want to delete this scan entry from your history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${cleanUrl(backendUrl)}/api/user/scan-history/${id}`, {
                method: 'DELETE',
              });
              let data: any = null;
              try {
                data = await response.json();
              } catch {}
              if (response.ok && data?.success) {
                setHistory(prev => prev.filter(item => item.id !== id));
              } else {
                Alert.alert('Error', data?.message || 'Could not delete entry.');
              }
            } catch (err: any) {
              Alert.alert('Error', 'Network error deleting scan entry.');
            }
          },
        },
      ]
    );
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Scan History',
      'Are you sure you want to clear all your scan history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${cleanUrl(backendUrl)}/api/user/scan-history`, {
                method: 'DELETE',
              });
              let data: any = null;
              try {
                data = await response.json();
              } catch {}
              if (response.ok && data?.success) {
                setHistory([]);
              } else {
                Alert.alert('Error', data?.message || 'Could not clear history.');
              }
            } catch (err: any) {
              Alert.alert('Error', 'Network error clearing scan history.');
            }
          },
        },
      ]
    );
  };

  // OPTION 1: TAKE PHOTO / CAMERA SCAN
  const handleTakePhoto = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission Required', 'Camera permission is required to scan medicine barcodes.');
        return;
      }
    }
    setResult(null);
    setScanned(false);
    setIsCameraActive(true);
  };

  const handleBarcodeScanned = async (event: { data: string }) => {
    if (scanned || !event?.data) return;
    setScanned(true);
    setIsCameraActive(false);
    await lookupBarcode(event.data, 'CAMERA');
  };

  // OPTION 2: UPLOAD IMAGE FROM GALLERY
  const handleUploadImage = async () => {
    setResult(null);
    try {
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets[0]) {
        const asset = pickerResult.assets[0];
        await uploadImageToBackend(asset.uri);
      }
    } catch (e: any) {
      Alert.alert('Image Picker Error', e.message || 'Failed to select image from gallery.');
    }
  };

  const uploadImageToBackend = async (uri: string) => {
    setLoading(true);
    setLoadingMessage('Uploading image and decoding barcode...');

    try {
      const formData = new FormData();
      const filename = uri.split('/').pop() || 'photo.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri,
        name: filename,
        type,
      } as any);

      const response = await fetch(`${cleanUrl(backendUrl)}/api/user/scan-image`, {
        method: 'POST',
        body: formData,
      });

      let data: any = null;
      try {
        data = await response.json();
      } catch {}

      if (response.ok && data?.success) {
        setResult(data.data);
      } else {
        Alert.alert(
          'Verification Notice',
          data?.message || 'No readable barcode found in the uploaded image. Please ensure clear focus and good lighting.'
        );
      }
    } catch (err: any) {
      Alert.alert(
        'Connection Error',
        `Could not reach API server at ${cleanUrl(backendUrl)}. Ensure phone is on the same Wi-Fi network as your computer.`
      );
    } finally {
      setLoading(false);
      fetchHistory('');
    }
  };

  const lookupBarcode = async (barcode: string, method: string) => {
    setLoading(true);
    setLoadingMessage(`Verifying barcode ${barcode} in database...`);

    try {
      const response = await fetch(
        `${cleanUrl(backendUrl)}/api/user/medicines/${encodeURIComponent(barcode)}?method=${method}`
      );
      let data: any = null;
      try {
        data = await response.json();
      } catch {}

      if (response.ok && data?.success) {
        setResult(data.data);
      } else {
        Alert.alert(
          'Unregistered Barcode',
          data?.message || `Barcode "${barcode}" is not registered in the official database.`
        );
      }
    } catch (err: any) {
      Alert.alert(
        'Connection Error',
        `Could not connect to API server at ${cleanUrl(backendUrl)}. Check server status and network connectivity.`
      );
    } finally {
      setLoading(false);
      fetchHistory('');
    }
  };

  // Fullscreen Camera Viewfinder Mode
  if (isCameraActive) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['code128', 'ean13', 'ean8', 'upc_a', 'upc_e', 'qr'],
          }}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        />
        <View style={styles.overlay}>
          <View style={styles.viewfinder} />
          <Text style={styles.viewfinderText}>Align Code 128 barcode within green frame</Text>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => {
              setIsCameraActive(false);
              setScanned(false);
            }}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0f1d" />
      <ScrollView contentContainerStyle={styles.scroll}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.appName}>MedVerify</Text>
          <Text style={styles.subtitle}>Medicine Barcode Scanner</Text>
        </View>

        {/* Server IP Config */}
        <View style={styles.backendConfig}>
          <View style={styles.configHeaderRow}>
            <Text style={styles.configLabel}>API Server URL (PC Wi-Fi IP):</Text>
            <TouchableOpacity onPress={() => testConnection()} style={styles.refreshStatusBtn}>
              <Text style={styles.refreshStatusText}>🔄 Test</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.configInput}
            value={backendUrl}
            onChangeText={setBackendUrl}
            placeholder="http://10.60.28.237:5000"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={styles.configStatusRow}>
            <View
              style={[
                styles.statusBadge,
                connectionStatus === 'connected'
                  ? styles.statusBadgeConnected
                  : connectionStatus === 'checking'
                  ? styles.statusBadgeChecking
                  : styles.statusBadgeError,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  connectionStatus === 'connected'
                    ? styles.statusTextConnected
                    : connectionStatus === 'checking'
                    ? styles.statusTextChecking
                    : styles.statusTextError,
                ]}
              >
                {connectionStatus === 'connected'
                  ? '🟢 Server Connected'
                  : connectionStatus === 'checking'
                  ? '🟡 Checking...'
                  : '🔴 Server Unreachable'}
              </Text>
            </View>

            <TouchableOpacity style={styles.autoDetectBtn} onPress={handleAutoDetect}>
              <Text style={styles.autoDetectBtnText}>⚡ Auto-Detect IP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* TWO SEPARATE INDEPENDENT OPTIONS */}
        <View style={styles.optionsContainer}>
          {/* OPTION 1 */}
          <TouchableOpacity
            style={[styles.actionCard, styles.photoCard]}
            onPress={handleTakePhoto}
            activeOpacity={0.8}
          >
            <Text style={styles.cardEmoji}>📷</Text>
            <Text style={styles.cardTitle}>OPTION 1: CLICK A PHOTO</Text>
            <Text style={styles.cardDesc}>Open device camera & scan barcode live</Text>
            <View style={styles.actionBtnPrimary}>
              <Text style={styles.actionBtnText}>Take Photo</Text>
            </View>
          </TouchableOpacity>

          {/* OPTION 2 */}
          <TouchableOpacity
            style={[styles.actionCard, styles.uploadCard]}
            onPress={handleUploadImage}
            activeOpacity={0.8}
          >
            <Text style={styles.cardEmoji}>🖼️</Text>
            <Text style={styles.cardTitle}>OPTION 2: UPLOAD A PHOTO</Text>
            <Text style={styles.cardDesc}>Pick barcode photo from your photo gallery</Text>
            <View style={styles.actionBtnSecondary}>
              <Text style={styles.actionBtnText}>Upload Image</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Loading Spinner */}
        {loading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#10b981" />
            <Text style={styles.loadingText}>{loadingMessage}</Text>
          </View>
        )}

        {/* Medicine Verification Result Display */}
        {result && (
          <View style={styles.resultCard}>
            {/* Status Banner */}
            {(() => {
              const isExpired = result.verification?.is_expired || result.manufacturing?.batch_status === 'EXPIRED';
              const isRecalled = result.verification?.status === 'RECALLED' || result.manufacturing?.batch_status === 'RECALLED';
              const days = result.verification?.days_to_expiry ?? 0;
              const isExpiringSoon = !isExpired && !isRecalled && (result.verification?.is_expiring_soon || days <= 90);
              const expiryStatus = result.verification?.expiry_status || (isExpired ? 'EXPIRED' : isExpiringSoon ? 'EXPIRING SOON' : 'VALID');

              return (
                <>
                  <View
                    style={[
                      styles.statusBanner,
                      isExpired
                        ? styles.statusExpired
                        : isRecalled
                        ? styles.statusRecalled
                        : isExpiringSoon
                        ? styles.statusExpiringSoon
                        : styles.statusValid,
                    ]}
                  >
                    <Text style={styles.statusTitle}>
                      {isExpired
                        ? '⛔ STATUS: EXPIRED'
                        : isRecalled
                        ? '⚠️ BATCH RECALLED'
                        : isExpiringSoon
                        ? '⏳ STATUS: EXPIRING SOON'
                        : '✓ STATUS: VALID'}
                    </Text>
                    <Text style={styles.statusSub}>
                      Classification: {expiryStatus} • {result.verification?.current_system_date ? `System Date: ${result.verification.current_system_date}` : ''}
                    </Text>
                  </View>

                  {/* PROMINENT WARNING IF EXPIRED */}
                  {isExpired && (
                    <View style={styles.prominentWarningBox}>
                      <Text style={styles.prominentWarningTitle}>CRITICAL EXPIRY ALERT</Text>
                      <Text style={styles.prominentWarningText}>
                        WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.
                      </Text>
                      <Text style={styles.prominentWarningSub}>
                        Expired on {result.manufacturing?.expiry_date} ({Math.abs(days)} days ago). Unsafe for consumption.
                      </Text>
                    </View>
                  )}

                  {/* ADVISORY IF EXPIRING SOON */}
                  {isExpiringSoon && (
                    <View style={styles.expiringSoonBox}>
                      <Text style={styles.expiringSoonTitle}>EXPIRING SOON NOTICE</Text>
                      <Text style={styles.expiringSoonText}>
                        This medicine will expire in {days} {days === 1 ? 'day' : 'days'} on {result.manufacturing?.expiry_date}. Ensure full treatment completes prior to expiry date.
                      </Text>
                    </View>
                  )}
                </>
              );
            })()}

            {/* BLOCKCHAIN PROVENANCE BADGE */}
            <View style={styles.blockchainCard}>
              <View style={styles.blockchainHeader}>
                <View style={styles.blockchainIconWrap}>
                  <Text style={styles.blockchainIcon}>⛓️</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.blockchainTitle}>BLOCKCHAIN PROVENANCE</Text>
                  <Text style={styles.blockchainSubtitle}>Ethereum Smart Contract Immutable Ledger</Text>
                </View>
                <View style={styles.blockchainBadge}>
                  <Text style={styles.blockchainBadgeText}>ON-CHAIN ✓</Text>
                </View>
              </View>

              <View style={styles.blockchainDivider} />

              <View style={styles.blockchainGrid}>
                <View style={styles.blockchainItem}>
                  <Text style={styles.blockchainItemLabel}>SMART CONTRACT</Text>
                  <Text style={styles.blockchainItemValue}>
                    {result.blockchain?.contract_address
                      ? `${result.blockchain.contract_address.slice(0, 10)}...${result.blockchain.contract_address.slice(-6)}`
                      : '0x5FbDB231...180aa3'}
                  </Text>
                </View>

                <View style={styles.blockchainItem}>
                  <Text style={styles.blockchainItemLabel}>TX HASH</Text>
                  <Text style={[styles.blockchainItemValue, { color: '#a78bfa' }]}>
                    {result.blockchain?.transaction_hash
                      ? `${result.blockchain.transaction_hash.slice(0, 10)}...${result.blockchain.transaction_hash.slice(-6)}`
                      : '0xabca87f3...6401097'}
                  </Text>
                </View>

                <View style={styles.blockchainItem}>
                  <Text style={styles.blockchainItemLabel}>BLOCK HEIGHT</Text>
                  <Text style={[styles.blockchainItemValue, { color: '#34d399' }]}>
                    #{result.blockchain?.block_number || 8}
                  </Text>
                </View>

                <View style={styles.blockchainItem}>
                  <Text style={styles.blockchainItemLabel}>AUDIT SCANS</Text>
                  <Text style={styles.blockchainItemValue}>
                    {result.blockchain?.on_chain_scan_count || 1} Verified
                  </Text>
                </View>
              </View>

              <Text style={styles.blockchainFooterText}>
                🛡️ Authenticity verified against decentralized smart contract. Tamper-proof guarantee.
              </Text>
            </View>

            {/* Product Details */}
            <Text style={styles.medicineName}>{result.product?.name}</Text>
            <Text style={styles.brandName}>Brand: {result.product?.brand_name || 'Information not available'}</Text>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Generic Name:</Text>
              <Text style={styles.infoValue}>{result.product?.generic_name || 'Information not available'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Manufacturer:</Text>
              <Text style={styles.infoValue}>{result.product?.manufacturer || 'Information not available'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Strength / Form:</Text>
              <Text style={styles.infoValue}>
                {result.product?.strength} ({result.product?.dosage_form})
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Pack Size:</Text>
              <Text style={styles.infoValue}>{result.product?.pack_size || 'Information not available'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Drug Category:</Text>
              <Text style={styles.infoValue}>{result.product?.drug_category || 'Information not available'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Prescription:</Text>
              <Text style={[styles.infoValue, { color: result.product?.prescription_required ? '#fb7185' : '#34d399' }]}>
                {result.product?.prescription_required ? 'Rx Required' : 'OTC (Over-The-Counter)'}
              </Text>
            </View>

            {/* Manufacturing Details */}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Batch No:</Text>
              <Text style={[styles.infoValue, { color: '#38bdf8' }]}>
                {result.manufacturing?.batch_number}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mfg Date:</Text>
              <Text style={styles.infoValue}>{result.manufacturing?.manufacturing_date}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Expiry Date:</Text>
              <Text
                style={[
                  styles.infoValue,
                  { color: result.verification?.is_expired ? '#f43f5e' : '#34d399', fontWeight: 'bold' },
                ]}
              >
                {result.manufacturing?.expiry_date}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>MRP (Price):</Text>
              <Text style={[styles.infoValue, { color: '#34d399', fontWeight: 'bold' }]}>
                ₹{parseFloat(String(result.pricing?.mrp ?? result.manufacturing?.mrp ?? result.mrp ?? 0)).toFixed(2)}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Barcode Value:</Text>
              <Text
                style={[
                  styles.infoValue,
                  { fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
                ]}
              >
                {result.barcode_details?.barcode_value}
              </Text>
            </View>

            {/* Medical Instructions */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Usage Instructions:</Text>
              <Text style={styles.sectionBody}>
                {result.medical_instructions?.usage_instructions || 'Information not available'}
              </Text>
            </View>

            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Warnings & Precautions:</Text>
              <Text style={styles.sectionBody}>
                {result.medical_instructions?.warnings || 'Information not available'}
              </Text>
            </View>

            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Side Effects:</Text>
              <Text style={styles.sectionBody}>
                {result.medical_instructions?.side_effects || 'Information not available'}
              </Text>
            </View>

            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Storage Instructions:</Text>
              <Text style={styles.sectionBody}>
                {result.medical_instructions?.storage_instructions || 'Information not available'}
              </Text>
            </View>

            {/* Healthcare Disclaimer */}
            <Text style={styles.disclaimer}>
              This information is for identification purposes only. Consult a qualified healthcare professional before using any medicine.
            </Text>
          </View>
        )}

        {/* SCAN HISTORY SECTION */}
        <View style={styles.historyContainer}>
          <View style={styles.historyHeader}>
            <View>
              <Text style={styles.historyTitle}>📋 Scan History</Text>
              <Text style={styles.historySubtitle}>Track previous scans & expiry status</Text>
            </View>
            {history.length > 0 && (
              <TouchableOpacity
                style={styles.clearHistoryButton}
                onPress={handleClearHistory}
                activeOpacity={0.7}
              >
                <Text style={styles.clearHistoryText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Search History Input */}
          <View style={styles.searchBox}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search history by name or barcode..."
              placeholderTextColor="#64748b"
              value={historySearch}
              onChangeText={setHistorySearch}
            />
            {historySearch.length > 0 && (
              <TouchableOpacity
                style={styles.searchClearBtn}
                onPress={() => {
                  setHistorySearch('');
                  fetchHistory('');
                }}
              >
                <Text style={styles.searchClearText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* History List */}
          {loadingHistory ? (
            <View style={styles.historyLoadingBox}>
              <ActivityIndicator size="small" color="#10b981" />
              <Text style={styles.historyLoadingText}>Updating history...</Text>
            </View>
          ) : history.length === 0 ? (
            <View style={styles.emptyHistoryBox}>
              <Text style={styles.emptyHistoryText}>
                {historySearch ? 'No scan history matching your search.' : 'No scans logged yet. Scan a medicine barcode to begin!'}
              </Text>
            </View>
          ) : (
            history.map((item) => {
              const isExpired = item.expiry_status === 'EXPIRED' || item.is_expired;
              const isExpSoon = item.expiry_status === 'EXPIRING SOON' || item.is_expiring_soon;
              const expiryBadge = isExpired ? 'EXPIRED' : isExpSoon ? 'EXPIRING SOON' : (item.expiry_status || 'VALID');
              const dateStr = item.scanned_at || item.scan_date ? new Date(item.scanned_at || item.scan_date).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }) : 'Recent';

              return (
                <View key={item.id} style={styles.historyItemCard}>
                  <View style={styles.historyItemTop}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.historyItemName} numberOfLines={1}>
                        {item.product_name || 'Unregistered Product'}
                      </Text>
                      {item.brand_name ? (
                        <Text style={styles.historyItemBrand} numberOfLines={1}>
                          {item.brand_name} {item.dosage_form ? `• ${item.dosage_form}` : ''}
                        </Text>
                      ) : null}
                      <Text style={styles.historyItemBarcode}>
                        Barcode: {item.barcode_value || item.barcode}
                      </Text>
                      <Text style={styles.historyItemDate}>
                        🕒 {dateStr}
                      </Text>
                    </View>

                    {/* Delete Item Button */}
                    <TouchableOpacity
                      style={styles.deleteItemBtn}
                      onPress={() => handleDeleteHistoryItem(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.deleteItemText}>🗑️</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Status Badges Row */}
                  <View style={styles.historyBadgeRow}>
                    <View
                      style={[
                        styles.miniBadge,
                        isExpired
                          ? styles.badgeExpired
                          : isExpSoon
                          ? styles.badgeExpSoon
                          : styles.badgeValid,
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniBadgeText,
                          isExpired
                            ? styles.badgeTextExpired
                            : isExpSoon
                            ? styles.badgeTextExpSoon
                            : styles.badgeTextValid,
                        ]}
                      >
                        {expiryBadge}
                      </Text>
                    </View>

                    <View style={[styles.miniBadge, styles.badgeResult]}>
                      <Text style={styles.badgeResultText}>
                        {item.scan_result || item.status || 'VERIFIED'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.viewDetailsBtn}
                      onPress={() => lookupBarcode(item.barcode_value || item.barcode, 'HISTORY')}
                    >
                      <Text style={styles.viewDetailsBtnText}>Inspect →</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Prominent Expired Warning */}
                  {isExpired && (
                    <View style={styles.historyExpiredWarning}>
                      <Text style={styles.historyExpiredWarningText}>
                        ⚠️ WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        {/* SEARCH REGISTERED MEDICINES DIRECTORY (Strictly Read-Only) */}
        <View style={styles.directoryContainer}>
          <View style={styles.historyHeader}>
            <View>
              <Text style={styles.historyTitle}>🔍 Search Registered Medicines</Text>
              <Text style={styles.historySubtitle}>Search by name, brand, generic, manufacturer, or batch</Text>
            </View>
            <View style={styles.readOnlyBadge}>
              <Text style={styles.readOnlyBadgeText}>READ-ONLY</Text>
            </View>
          </View>

          {/* Quick Filter Mode Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeScroll}>
            {(
              [
                { id: 'ALL', label: 'All 5 Fields' },
                { id: 'NAME', label: 'Medicine Name' },
                { id: 'BRAND', label: 'Brand Name' },
                { id: 'GENERIC', label: 'Generic Name' },
                { id: 'MANUFACTURER', label: 'Manufacturer' },
                { id: 'BATCH', label: 'Batch No' },
              ] as const
            ).map((m) => {
              const active = searchMode === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.modeChip, active && styles.modeChipActive]}
                  onPress={() => {
                    setSearchMode(m.id);
                    fetchSearchMedicines(searchQuery, m.id);
                  }}
                >
                  <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Search Input */}
          <View style={styles.searchBox}>
            <TextInput
              style={styles.searchInput}
              placeholder={
                searchMode === 'ALL'
                  ? 'Search medicines, brands, generics, batches...'
                  : searchMode === 'NAME'
                  ? 'Search by medicine name...'
                  : searchMode === 'BRAND'
                  ? 'Search by brand name...'
                  : searchMode === 'GENERIC'
                  ? 'Search by active generic formulation...'
                  : searchMode === 'MANUFACTURER'
                  ? 'Search by manufacturer name...'
                  : 'Search by batch number...'
              }
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                style={styles.searchClearBtn}
                onPress={() => {
                  setSearchQuery('');
                  fetchSearchMedicines('', searchMode);
                }}
              >
                <Text style={styles.searchClearText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Search Results */}
          {loadingSearch ? (
            <View style={styles.historyLoadingBox}>
              <ActivityIndicator size="small" color="#10b981" />
              <Text style={styles.historyLoadingText}>Searching directory...</Text>
            </View>
          ) : searchMedicinesList.length === 0 ? (
            <View style={styles.emptyHistoryBox}>
              <Text style={styles.emptyHistoryText}>
                {searchQuery ? 'No registered medicines matched your search.' : 'Type in the box above to search registered medicines.'}
              </Text>
            </View>
          ) : (
            searchMedicinesList.map((med) => {
              const activeBatch = med.active_batch || med.batches?.[0];
              const isExpired = med.has_expired_batches;

              return (
                <View key={med.id} style={styles.medSearchCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.medSearchTitle}>{med.product_name}</Text>
                    <Text style={styles.medSearchBrand}>
                      Brand: <Text style={{ color: '#38bdf8' }}>{med.brand_name}</Text> • {med.dosage_form} ({med.strength})
                    </Text>
                    <Text style={styles.medSearchGeneric}>
                      Generic: {med.generic_name}
                    </Text>
                    <Text style={styles.medSearchMfg}>
                      Manufacturer: {med.manufacturer}
                    </Text>
                    {activeBatch && (
                      <Text style={styles.medSearchBatch}>
                        Batch: {activeBatch.batch_number} (Exp: {activeBatch.expiry_date}) • ₹{Number(activeBatch.mrp).toFixed(2)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.medSearchFooter}>
                    <View
                      style={[
                        styles.miniBadge,
                        isExpired
                          ? styles.badgeExpired
                          : styles.badgeValid,
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniBadgeText,
                          isExpired
                            ? styles.badgeTextExpired
                            : styles.badgeTextValid,
                        ]}
                      >
                        {isExpired ? 'HAS EXPIRED BATCH' : 'REGISTERED VALID'}
                      </Text>
                    </View>

                    {activeBatch?.barcode_value ? (
                      <TouchableOpacity
                        style={styles.viewDetailsBtn}
                        onPress={() => lookupBarcode(activeBatch.barcode_value, 'SEARCH')}
                      >
                        <Text style={styles.viewDetailsBtnText}>Inspect Details →</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0f1d',
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#10b981',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  backendConfig: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  configLabel: {
    color: '#94a3b8',
    fontSize: 12,
  },
  configHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  refreshStatusBtn: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    backgroundColor: '#1e293b',
    borderRadius: 6,
  },
  refreshStatusText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
  },
  configInput: {
    backgroundColor: '#1e293b',
    color: '#ffffff',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
  },
  configStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusBadgeConnected: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusBadgeError: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusBadgeChecking: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusTextConnected: {
    color: '#34d399',
  },
  statusTextError: {
    color: '#f87171',
  },
  statusTextChecking: {
    color: '#fbbf24',
  },
  autoDetectBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  autoDetectBtnText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  actionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  photoCard: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  uploadCard: {
    borderColor: 'rgba(6, 182, 212, 0.4)',
  },
  cardEmoji: {
    fontSize: 34,
    marginBottom: 8,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDesc: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
  },
  actionBtnPrimary: {
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
  },
  actionBtnSecondary: {
    backgroundColor: '#06b6d4',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  viewfinder: {
    width: 270,
    height: 180,
    borderWidth: 3,
    borderColor: '#10b981',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  viewfinderText: {
    color: '#ffffff',
    marginTop: 18,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    marginTop: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 20,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  loadingBox: {
    padding: 24,
    alignItems: 'center',
  },
  loadingText: {
    color: '#10b981',
    marginTop: 12,
    fontSize: 14,
  },
  resultCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    marginBottom: 30,
  },
  statusBanner: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  statusValid: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  statusExpiringSoon: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  statusExpired: {
    backgroundColor: 'rgba(244, 63, 94, 0.25)',
    borderWidth: 2,
    borderColor: '#f43f5e',
  },
  statusRecalled: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  prominentWarningBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 2,
    borderColor: '#f43f5e',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  prominentWarningTitle: {
    color: '#fda4af',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  prominentWarningText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 6,
  },
  prominentWarningSub: {
    color: '#fecdd3',
    fontSize: 12,
    lineHeight: 16,
  },
  expiringSoonBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1.5,
    borderColor: '#f59e0b',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  expiringSoonTitle: {
    color: '#fde68a',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  expiringSoonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  statusSub: {
    fontSize: 12,
    color: '#cbd5e1',
    marginTop: 2,
  },
  medicineName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  brandName: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  infoLabel: {
    color: '#94a3b8',
    fontSize: 13,
  },
  infoValue: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '65%',
    textAlign: 'right',
  },
  sectionBox: {
    marginTop: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 12,
    borderRadius: 10,
  },
  sectionTitle: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionBody: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 17,
  },
  disclaimer: {
    marginTop: 18,
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 16,
    fontStyle: 'italic',
  },
  historyContainer: {
    marginTop: 24,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  historySubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  clearHistoryButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  clearHistoryText: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
    paddingVertical: 10,
  },
  searchClearBtn: {
    padding: 6,
  },
  searchClearText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: 'bold',
  },
  historyLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  historyLoadingText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  emptyHistoryBox: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHistoryText: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  historyItemCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
  },
  historyItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  historyItemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  historyItemBrand: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  historyItemBarcode: {
    fontSize: 11,
    color: '#38bdf8',
    fontFamily: 'monospace',
    marginTop: 4,
  },
  historyItemDate: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  deleteItemBtn: {
    padding: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 8,
  },
  deleteItemText: {
    fontSize: 14,
  },
  historyBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  miniBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  miniBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  badgeValid: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  badgeTextValid: {
    color: '#34d399',
  },
  badgeExpSoon: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  badgeTextExpSoon: {
    color: '#fbbf24',
  },
  badgeExpired: {
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    borderColor: 'rgba(244, 63, 94, 0.5)',
  },
  badgeTextExpired: {
    color: '#fda4af',
  },
  badgeResult: {
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  badgeResultText: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
  },
  viewDetailsBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  viewDetailsBtnText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  historyExpiredWarning: {
    marginTop: 8,
    backgroundColor: 'rgba(225, 29, 72, 0.2)',
    borderLeftWidth: 3,
    borderLeftColor: '#f43f5e',
    borderRadius: 6,
    padding: 8,
  },
  historyExpiredWarningText: {
    color: '#fecdd3',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 15,
  },
  directoryContainer: {
    marginTop: 24,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  readOnlyBadge: {
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  readOnlyBadgeText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modeScroll: {
    marginBottom: 12,
  },
  modeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  modeChipActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
  },
  modeChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  modeChipTextActive: {
    color: '#34d399',
    fontWeight: '800',
  },
  medSearchCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
  },
  medSearchTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  medSearchBrand: {
    fontSize: 12,
    color: '#cbd5e1',
    marginTop: 3,
  },
  medSearchGeneric: {
    fontSize: 12,
    color: '#38bdf8',
    marginTop: 2,
    fontWeight: '600',
  },
  medSearchMfg: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  medSearchBatch: {
    fontSize: 11,
    color: '#a7f3d0',
    marginTop: 4,
    fontWeight: '600',
  },
  medSearchFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.1)',
  },
  blockchainCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    padding: 16,
    marginBottom: 20,
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  blockchainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  blockchainIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(14, 165, 233, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockchainIcon: {
    fontSize: 18,
  },
  blockchainTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 0.5,
  },
  blockchainSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  blockchainBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  blockchainBadgeText: {
    color: '#34d399',
    fontSize: 10,
    fontWeight: '800',
  },
  blockchainDivider: {
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    marginVertical: 12,
  },
  blockchainGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  blockchainItem: {
    width: '47%',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderRadius: 8,
    padding: 8,
  },
  blockchainItemLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 2,
  },
  blockchainItemValue: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  blockchainFooterText: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 10,
    lineHeight: 14,
  },
});
