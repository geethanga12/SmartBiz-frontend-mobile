// File: src/screens/Sales/Sales.js (UPDATED)
import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import {
  Card,
  Title,
  Text,
  ActivityIndicator,
  SegmentedButtons,
  Chip,
  Button,
  Snackbar,
} from 'react-native-paper';
import { api } from '../../services/api';

const formatCurrency = (value) => 
  new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(value);

export default function Sales() {
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('orders');
  const [snackVisible, setSnackVisible] = useState(false);
  const [snackMessage, setSnackMessage] = useState('');
  const [downloadingPDF, setDownloadingPDF] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [ordersResponse, itemsResponse] = await Promise.all([
        api.get('/api/v1/order'),
        api.get('/api/v1/item')
      ]);
      
      setOrders(ordersResponse.data || []);
      setItems(itemsResponse.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setSnackMessage('Failed to load data');
      setSnackVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const getItemName = (itemId) => {
    const item = items.find(item => item.id === itemId);
    return item ? item.name : `Item #${itemId}`;
  };

  const handleDownloadInvoice = async (orderId) => {
    setDownloadingPDF(prev => ({ ...prev, [orderId]: true }));
    
    try {
      const response = await api.get(`/api/v1/order/${orderId}/pdf`, {
        responseType: 'blob',
      });
      
      // For React Native, we'll show a success message
      // The actual file download would need platform-specific handling
      setSnackMessage('Invoice PDF generated successfully');
      setSnackVisible(true);
      
      // Note: In a real app, you'd use react-native-document-picker or similar
      // to save the PDF to the device's storage
      console.log('PDF blob received:', response.data);
      
    } catch (error) {
      console.error('Error downloading invoice:', error);
      setSnackMessage('Failed to generate invoice PDF');
      setSnackVisible(true);
    } finally {
      setDownloadingPDF(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const renderOrderCard = (order) => (
    <Card key={order.id} style={styles.orderCard}>
      <Card.Content>
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order #{order.id}</Text>
          <Text style={styles.orderAmount}>{formatCurrency(order.amount)}</Text>
        </View>
        
        <Text style={styles.orderDate}>
          {new Date(order.date).toLocaleDateString('en-LK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </Text>
        
        <View style={styles.statusContainer}>
          <Chip mode="outlined" style={styles.statusChip}>
            {order.status}
          </Chip>
        </View>
        
        {order.details && order.details.length > 0 && (
          <View style={styles.orderDetails}>
            <Text style={styles.detailsTitle}>Items:</Text>
            {order.details.map((detail, index) => (
              <Text key={index} style={styles.detailItem}>
                • {getItemName(detail.itemId)} x {detail.quantity} 
                {detail.price && ` @ ${formatCurrency(detail.price)}`}
              </Text>
            ))}
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderInvoiceCard = (order) => (
    <Card key={`invoice-${order.id}`} style={styles.invoiceCard}>
      <Card.Content>
        <View style={styles.invoiceHeader}>
          <View>
            <Text style={styles.invoiceNumber}>Invoice #{order.id}</Text>
            <Text style={styles.invoiceDate}>
              {new Date(order.date).toLocaleDateString('en-LK')}
            </Text>
          </View>
          <Text style={styles.invoiceAmount}>{formatCurrency(order.amount)}</Text>
        </View>
        
        <View style={styles.invoiceDetails}>
          <Text style={styles.customerLabel}>Customer ID: {order.customerId}</Text>
          {order.employeeId && (
            <Text style={styles.employeeLabel}>Processed by Employee: {order.employeeId}</Text>
          )}
        </View>

        {order.details && order.details.length > 0 && (
          <View style={styles.itemsList}>
            <Text style={styles.itemsTitle}>Items:</Text>
            {order.details.map((detail, index) => (
              <View key={index} style={styles.invoiceItem}>
                <Text style={styles.itemName}>{getItemName(detail.itemId)}</Text>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemQuantity}>Qty: {detail.quantity}</Text>
                  <Text style={styles.itemPrice}>
                    {formatCurrency(detail.price || 0)}
                  </Text>
                  {detail.subtotal && (
                    <Text style={styles.itemSubtotal}>
                      = {formatCurrency(detail.subtotal)}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.invoiceActions}>
          <Button
            mode="outlined"
            icon="file-pdf-box"
            onPress={() => handleDownloadInvoice(order.id)}
            loading={downloadingPDF[order.id]}
            disabled={downloadingPDF[order.id]}
            style={styles.pdfButton}
          >
            {downloadingPDF[order.id] ? 'Generating...' : 'Download PDF'}
          </Button>
        </View>
      </Card.Content>
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading sales data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Title style={styles.title}>Sales & Invoices</Title>
        
        <SegmentedButtons
          value={selectedTab}
          onValueChange={setSelectedTab}
          buttons={[
            {
              value: 'orders',
              label: 'Orders',
              icon: 'cart',
            },
            {
              value: 'invoices',
              label: 'Invoices',
              icon: 'file-document',
            },
          ]}
          style={styles.segmentedButtons}
        />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {selectedTab === 'orders' ? (
          <>
            {orders.map(renderOrderCard)}
            {orders.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No orders found</Text>
                <Text style={styles.emptySubtext}>Orders will appear here once created</Text>
              </View>
            )}
          </>
        ) : (
          <>
            {orders.map(renderInvoiceCard)}
            {orders.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No invoices found</Text>
                <Text style={styles.emptySubtext}>Invoices will appear here for completed orders</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <Snackbar
        visible={snackVisible}
        onDismiss={() => setSnackVisible(false)}
        duration={4000}
      >
        {snackMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: 16,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6200ee',
    marginBottom: 16,
  },
  segmentedButtons: {
    marginBottom: 8,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  // Order card styles
  orderCard: {
    marginBottom: 12,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4caf50',
  },
  orderDate: {
    color: '#666',
    marginBottom: 8,
  },
  statusContainer: {
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  statusChip: {
    backgroundColor: '#e3f2fd',
  },
  orderDetails: {
    marginTop: 8,
  },
  detailsTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  detailItem: {
    color: '#666',
    marginLeft: 8,
    marginBottom: 2,
  },
  // Invoice card styles
  invoiceCard: {
    marginBottom: 12,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#6200ee',
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  invoiceDate: {
    color: '#666',
    fontSize: 14,
  },
  invoiceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4caf50',
  },
  invoiceDetails: {
    marginBottom: 12,
  },
  customerLabel: {
    color: '#666',
    fontSize: 14,
  },
  employeeLabel: {
    color: '#666',
    fontSize: 14,
  },
  itemsList: {
    marginBottom: 16,
  },
  itemsTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  invoiceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    paddingLeft: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
  },
  itemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemQuantity: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
  },
  itemPrice: {
    fontSize: 14,
    marginRight: 8,
  },
  itemSubtotal: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  invoiceActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  pdfButton: {
    borderColor: '#6200ee',
  },
  // Empty state styles
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
});