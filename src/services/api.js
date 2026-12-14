// File: src/services/api.js (UPDATED with PDF support)
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert, Linking } from 'react-native';

// Use appropriate base URL for your setup:
// Android Emulator: http://10.0.2.2:8080
// iOS Simulator: http://localhost:8080  
// Physical Device: http://YOUR_COMPUTER_IP:8080
const BASE_URL = 'http://10.0.2.2:8080'; // Change this as needed

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, clear storage
      await AsyncStorage.multiRemove(['userToken', 'userEmail', 'userRole']);
    }
    return Promise.reject(error);
  }
);

// Enhanced API service with PDF and order methods
export const apiService = {
  // Order methods
  getOrders: async () => {
    const response = await api.get('/api/v1/order');
    return response.data;
  },

  getOrderById: async (orderId) => {
    const response = await api.get(`/api/v1/order/${orderId}`);
    return response.data;
  },

  // Item methods
  getItems: async () => {
    const response = await api.get('/api/v1/item');
    return response.data;
  },

  // Customer methods
  getCustomers: async () => {
    const response = await api.get('/api/v1/customer');
    return response.data;
  },

  getCustomerById: async (customerId) => {
    const response = await api.get(`/api/v1/customer/${customerId}`);
    return response.data;
  },

  // Employee methods
  getEmployees: async () => {
    const response = await api.get('/api/v1/employee');
    return response.data;
  },

  getEmployeeById: async (employeeId) => {
    const response = await api.get(`/api/v1/employee/${employeeId}`);
    return response.data;
  },

  // PDF and Invoice methods
  downloadInvoicePDF: async (orderId) => {
    try {
      const response = await api.get(`/api/v1/order/${orderId}/pdf`, {
        responseType: 'blob',
        timeout: 60000, // Increased timeout for PDF generation
      });

      return {
        success: true,
        blob: response.data,
        filename: `invoice_${orderId}.pdf`,
      };
    } catch (error) {
      console.error('PDF download error:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to generate PDF',
      };
    }
  },

  // Dashboard methods
  getDashboardOverview: async () => {
    const response = await api.get('/api/v1/dashboard/overview');
    return response.data;
  },

  // AI methods (from existing aiService)
  generateInsights: async (question) => {
    const response = await api.post('/api/v1/ai/insights', { question });
    return response.data;
  },

  generateEmail: async (type, context) => {
    const response = await api.post('/api/v1/ai/email', { type, context });
    return response.data;
  },

  generateMarketingPost: async (productInfo, promotion) => {
    const response = await api.post('/api/v1/ai/marketing', { 
      productInfo, 
      promotion 
    });
    return response.data;
  },

  processAIRequest: async (type, prompt) => {
    const response = await api.post('/api/v1/ai/request', {
      type,
      prompt,
      context: {}
    });
    return response.data;
  },
};

// File handling utilities for React Native
export const fileUtils = {
  // Handle PDF viewing/saving in React Native
  handlePDFDownload: async (orderId) => {
    try {
      const result = await apiService.downloadInvoicePDF(orderId);
      
      if (!result.success) {
        Alert.alert('Error', result.error);
        return false;
      }

      // For React Native, we'll show options for what to do with the PDF
      Alert.alert(
        'Invoice PDF Generated',
        'The invoice PDF has been generated successfully. In a production app, this would be saved to your device or opened in a PDF viewer.',
        [
          {
            text: 'OK',
            style: 'default',
          },
          {
            text: 'View in Browser',
            onPress: () => {
              // In a real app, you would:
              // 1. Save the blob to temporary storage
              // 2. Use Linking.openURL() to open it
              // 3. Or use react-native-pdf to display it inline
              console.log('PDF blob received, size:', result.blob?.size || 'unknown');
              
              // For demonstration, we'll show how this would work:
              // const tempPath = `${RNFS.DocumentDirectoryPath}/${result.filename}`;
              // await RNFS.writeFile(tempPath, result.blob, 'base64');
              // await Linking.openURL(`file://${tempPath}`);
            },
          },
        ]
      );

      return true;
    } catch (error) {
      console.error('Error handling PDF download:', error);
      Alert.alert('Error', 'Failed to generate invoice PDF');
      return false;
    }
  },

  // Convert blob to base64 for saving (if needed)
  blobToBase64: (blob) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        resolve(reader.result);
      };
      reader.readAsDataURL(blob);
    });
  },

  // Format file size for display
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },
};

// Keep the original api export for backward compatibility
export { api };