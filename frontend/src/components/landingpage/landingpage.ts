import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { jwtDecode } from 'jwt-decode';

export interface Order {
  order_id: number;
  order_no: string;
  date: string;
  status: 'delivered' | 'processing' | 'pending' | 'shipped' | 'cancelled';
  amount: number;
  items: number;
}

export interface Notification {
  id: number;
  message: string;
  date: string;
  read: boolean;
  type: 'order' | 'payment' | 'shipment' | 'general';
}

export interface ProductCategory {
  id: number;
  name: string;
  icon: string;
  count: number;
}

export interface RecentProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
}
@Component({
  selector: 'app-landingpage',
  imports: [CommonModule, FormsModule],
  templateUrl: './landingpage.html',
  styleUrl: './landingpage.css',
})
export class Landingpage {
   // User Data
  userData: any = {};
  
  // Summary Stats
  totalOrders: number = 25;
  ordersInTransit: number = 4;
  deliveredOrders: number = 20;
  pendingOrders: number = 1;
  outstandingAmount: number = 12450;
  notificationsCount: number = 5;
  
  // Orders
  recentOrders: Order[] = [];
  
  // Notifications
  notifications: Notification[] = [];
  unreadNotifications: number = 0;
  
  // Categories
  categories: ProductCategory[] = [];
  
  // Recent Products
  recentProducts: RecentProduct[] = [];
  
  // Account Summary
  accountSummary = {
    customerName: 'Harish',
    customerId: 'CUS00015',
    registeredSince: '2024',
    customerType: 'Premium',
    creditLimit: 500000,
    availableCredit: 375000
  };
  
  // Warehouse Info
  warehouseInfo = {
    name: 'Hyderabad Central Warehouse',
    stockStatus: 'Available',
    dispatchDate: 'Today'
  };
  
  // Quick Actions
  quickActions = [
    { label: 'Place New Order', icon: 'add_shopping_cart', route: '/orders/create', color: '#3b82f6' },
    { label: 'My Orders', icon: 'inventory_2', route: '/orders', color: '#22c55e' },
    { label: 'Payments', icon: 'payment', route: '/payments', color: '#f59e0b' },
    { label: 'Invoices', icon: 'receipt', route: '/invoices', color: '#8b5cf6' },
    { label: 'Download Statements', icon: 'file_download', route: '/statements', color: '#ec4899' },
    { label: 'Contact Support', icon: 'support_agent', route: '/support', color: '#06b6d4' },
    { label: 'My Profile', icon: 'person', route: '/profile', color: '#64748b' }
  ];
  
  // Shipment Tracking
  trackOrderNumber: string = '';
  
  // Payment Summary
  paymentSummary = {
    outstandingBalance: 12450,
    lastPayment: 35000,
    nextDueDate: '2026-08-15'
  };

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadRecentOrders();
    this.loadNotifications();
    this.loadCategories();
    this.loadRecentProducts();
  }

  /**
   * Load user data from token
   */
  loadUserData(): void {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = this.decodeToken(token);
        this.userData = {
          name: decoded.firstname || 'Customer',
          email: decoded.username || '',
          customerId: decoded.customer_id || 'CUS00015',
          role: decoded.role || 'Customer',
          registeredSince: '2024',
          customerType: 'Premium'
        };
        this.accountSummary.customerName = decoded.firstname || 'Customer';
        this.accountSummary.customerId = decoded.customer_id || 'CUS00015';
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }

  /**
   * Decode JWT token
   */
  private decodeToken(token: string): any {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid token format');
      }
      const payload = parts[1];
      const decoded = atob(payload);
      return JSON.parse(decoded);
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }

  /**
   * Load recent orders
   */
  loadRecentOrders(): void {
    this.recentOrders = [
      {
        order_id: 1001,
        order_no: 'ORD-1001',
        date: '2026-07-31',
        status: 'delivered',
        amount: 15000,
        items: 3
      },
      {
        order_id: 1002,
        order_no: 'ORD-1002',
        date: '2026-07-30',
        status: 'processing',
        amount: 8200,
        items: 2
      },
      {
        order_id: 1003,
        order_no: 'ORD-1003',
        date: '2026-07-28',
        status: 'pending',
        amount: 3500,
        items: 1
      },
      {
        order_id: 1004,
        order_no: 'ORD-1004',
        date: '2026-07-25',
        status: 'shipped',
        amount: 25000,
        items: 5
      },
      {
        order_id: 1005,
        order_no: 'ORD-1005',
        date: '2026-07-22',
        status: 'delivered',
        amount: 12000,
        items: 4
      }
    ];
  }

  /**
   * Load notifications
   */
  loadNotifications(): void {
    this.notifications = [
      {
        id: 1,
        message: 'Your order ORD-1002 has been shipped.',
        date: '2026-07-31T10:30:00',
        read: false,
        type: 'shipment'
      },
      {
        id: 2,
        message: 'Invoice INV-1254 is ready for download.',
        date: '2026-07-31T09:15:00',
        read: false,
        type: 'general'
      },
      {
        id: 3,
        message: 'Payment of ₹15,000 received for order ORD-1001.',
        date: '2026-07-30T16:45:00',
        read: false,
        type: 'payment'
      },
      {
        id: 4,
        message: 'Warehouse has dispatched your shipment.',
        date: '2026-07-30T14:20:00',
        read: true,
        type: 'shipment'
      },
      {
        id: 5,
        message: 'New product catalog available for Q3 2026.',
        date: '2026-07-29T11:00:00',
        read: true,
        type: 'general'
      }
    ];
    this.unreadNotifications = this.notifications.filter(n => !n.read).length;
  }

  /**
   * Load categories
   */
  loadCategories(): void {
    this.categories = [
      { id: 1, name: 'Electrical', icon: 'bolt', count: 45 },
      { id: 2, name: 'Hardware', icon: 'handyman', count: 32 },
      { id: 3, name: 'Gas Equipment', icon: 'propane_tank', count: 18 },
      { id: 4, name: 'Industrial Tools', icon: 'build', count: 27 },
      { id: 5, name: 'Safety Equipment', icon: 'safety_check', count: 15 },
      { id: 6, name: 'Accessories', icon: 'extension', count: 23 }
    ];
  }

  /**
   * Load recently viewed products
   */
  loadRecentProducts(): void {
    this.recentProducts = [
      {
        id: 1,
        name: 'Industrial Valve',
        category: 'Hardware',
        price: 2500,
        image: ''
      },
      {
        id: 2,
        name: 'Gas Meter',
        category: 'Gas Equipment',
        price: 4500,
        image: ''
      },
      {
        id: 3,
        name: 'Copper Pipe',
        category: 'Hardware',
        price: 850,
        image: ''
      },
      {
        id: 4,
        name: 'Pressure Regulator',
        category: 'Gas Equipment',
        price: 3200,
        image: ''
      }
    ];
  }

  /**
   * Get status badge class
   */
  getStatusClass(status: string): string {
    const classes: { [key: string]: string } = {
      'delivered': 'status-delivered',
      'processing': 'status-processing',
      'pending': 'status-pending',
      'shipped': 'status-shipped',
      'cancelled': 'status-cancelled'
    };
    return classes[status] || 'status-pending';
  }

  /**
   * Get status label
   */
  getStatusLabel(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  /**
   * Get order status icon
   */
  getStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'delivered': 'check_circle',
      'processing': 'hourglass_empty',
      'pending': 'pending',
      'shipped': 'local_shipping',
      'cancelled': 'cancel'
    };
    return icons[status] || 'pending';
  }

  /**
   * Format date
   */
  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * Format currency
   */
  formatCurrency(amount: number): string {
    return '₹' + amount.toLocaleString('en-IN');
  }

  /**
   * Track shipment
   */
  trackShipment(): void {
    if (!this.trackOrderNumber) {
      this.snackBar.open('Please enter an order number', 'Close', { duration: 3000 });
      return;
    }
    this.snackBar.open(`Tracking order: ${this.trackOrderNumber}`, 'Close', { duration: 3000 });
  }

  /**
   * Navigate to quick action
   */
  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  /**
   * View order details
   */
  viewOrder(order: Order): void {
    this.router.navigate(['/orders', order.order_id]);
  }

  /**
   * Mark all notifications as read
   */
  markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    this.unreadNotifications = 0;
    this.snackBar.open('All notifications marked as read', 'Close', { duration: 2000 });
  }

  /**
   * Get notification icon
   */
  getNotificationIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'order': 'shopping_bag',
      'payment': 'payment',
      'shipment': 'local_shipping',
      'general': 'notifications'
    };
    return icons[type] || 'notifications';
  }

  /**
   * Get notification color
   */
  getNotificationColor(type: string): string {
    const colors: { [key: string]: string } = {
      'order': '#3b82f6',
      'payment': '#22c55e',
      'shipment': '#f59e0b',
      'general': '#8b5cf6'
    };
    return colors[type] || '#64748b';
  }

  /**
   * Get greeting based on time
   */
  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  /**
   * Get current date
   */
  getCurrentDate(): string {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  /**
   * Place new order
   */
  placeNewOrder(): void {
    this.router.navigate(['/orders/create']);
  }

  /**
   * Make payment
   */
  makePayment(): void {
    this.router.navigate(['/payments']);
  }
}
