import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { timeout } from 'rxjs';
import { Store } from '../../interfaces/stores/store';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';

interface StoreTypeSummary {
  name: string;
  icon: string;
  count: number;
}

@Component({
  selector: 'app-landingpage',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './landingpage.html',
  styleUrl: './landingpage.css',
})
export class Landingpage implements OnInit {
  userData = {
    name: '',
    role: '',
    employeeCode: '',
  };

  stores: Store[] = [];
  storeTypes: StoreTypeSummary[] = [];
  isLoading = false;
  loadError = '';

  totalStores = 0;
  activeStores = 0;
  inactiveStores = 0;
  onlineStores = 0;
  deliveryStores = 0;
  pickupStores = 0;
  visibleStores = 0;
  autoAcceptStores = 0;
  gstStores = 0;

  get cityCount(): number {
    return new Set(this.stores.map((store) => store.city?.trim()).filter(Boolean)).size;
  }

  get stateCount(): number {
    return new Set(this.stores.map((store) => store.state?.trim()).filter(Boolean)).size;
  }

  quickActions = [
    { label: 'Stores', icon: 'storefront', route: '/stores', color: '#3b82f6' },
    { label: 'Products', icon: 'inventory_2', route: '/products', color: '#22c55e' },
    { label: 'Warehouses', icon: 'warehouse', route: '/warehouse', color: '#f59e0b' },
    { label: 'Onboarding', icon: 'how_to_reg', route: '/onboarding', color: '#8b5cf6' },
  ];

  constructor(
    private router: Router,
    private storeService: StoreService,
    private authService: GetLoginFromTokenService,
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadStores();
  }

  private loadUserData(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.userData = {
      name: [user.firstname, user.lastname].filter(Boolean).join(' ') || user.username,
      role: user.role_name || 'User',
      employeeCode: user.employee_code || String(user.userid),
    };
  }

  private loadStores(): void {
    const userId = this.authService.currentUser()?.userid;
    if (!userId) {
      this.loadError = 'Please sign in again to load your store details.';
      return;
    }

    this.isLoading = true;
    this.loadError = '';
    this.storeService.getStoreDetails(userId).pipe(timeout({ first: 15000 })).subscribe({
      next: (response: any) => {
        if (!response?.status) {
          this.loadError = response?.message || 'Unable to load store details.';
          this.isLoading = false;
          return;
        }

        const rows = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : [];
        this.stores = rows.filter((store: Store) => !this.toBoolean(store.is_deleted));
        this.updateStoreSummary();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Unable to load dashboard stores', error);
        this.loadError = error?.name === 'TimeoutError'
          ? 'The store request timed out. Check that the API is running and try again.'
          : error?.error?.detail || 'Unable to load store details.';
        this.isLoading = false;
      },
    });
  }

  private updateStoreSummary(): void {
    this.totalStores = this.stores.length;
    this.activeStores = this.stores.filter((store) => this.isStoreActive(store)).length;
    this.inactiveStores = this.totalStores - this.activeStores;
    this.onlineStores = this.stores.filter((store) => this.toBoolean(store.accept_online_orders)).length;
    this.deliveryStores = this.stores.filter((store) => this.toBoolean(store.delivery_available)).length;
    this.pickupStores = this.stores.filter((store) => this.toBoolean(store.pickup_available)).length;
    this.visibleStores = this.stores.filter((store) => this.toBoolean(store.visible_to_customers)).length;
    this.autoAcceptStores = this.stores.filter((store) => this.toBoolean(store.auto_accept_orders)).length;
    this.gstStores = this.stores.filter((store) => this.toBoolean(store.gst_enabled)).length;

    const typeCounts = new Map<string, number>();
    this.stores.forEach((store) => {
      const type = store.store_type?.trim() || 'Unspecified';
      typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
    });
    this.storeTypes = Array.from(typeCounts.entries()).map(([name, count], index) => ({
      name,
      count,
      icon: this.getStoreTypeIcon(name, index),
    }));
  }

  isStoreActive(store: Store): boolean {
    return this.toBoolean(store.is_active);
  }

  private toBoolean(value: unknown): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    return ['true', '1', 'yes', 'y', 'active'].includes(String(value ?? '').trim().toLowerCase());
  }

  private getStoreTypeIcon(type: string, index: number): string {
    const value = type.toLowerCase();
    if (value.includes('super') || value.includes('market') || value.includes('retail')) return 'storefront';
    if (value.includes('grocery') || value.includes('food')) return 'shopping_basket';
    if (value.includes('pharmacy') || value.includes('medical')) return 'medical_services';
    if (value.includes('warehouse') || value.includes('distribution')) return 'warehouse';
    if (value.includes('electronics')) return 'devices';
    const icons = ['store', 'business', 'local_mall', 'domain'];
    return icons[index % icons.length];
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  getCurrentDate(): string {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  getCurrentYear(): number {
    return new Date().getFullYear();
  }

  formatLocation(store: Store): string {
    return [store.city, store.state, store.pincode].filter(Boolean).join(', ') || 'Location not provided';
  }

  formatContact(store: Store): string {
    const name = store.owner_name || store.contact_person;
    const phone = store.owner_mobile || store.contact_number;
    return [name, phone].filter(Boolean).join(' · ') || store.email || store.owner_email || 'Contact not provided';
  }

  getStoreStatusClass(store: Store): string {
    return this.isStoreActive(store) ? 'status-delivered' : 'status-cancelled';
  }

  getStoreServiceSummary(store: Store): string {
    const services = [
      store.accept_online_orders ? 'Online orders' : '',
      store.delivery_available ? 'Delivery' : '',
      store.pickup_available ? 'Pickup' : '',
    ].filter(Boolean);
    return services.join(' · ') || 'No customer services enabled';
  }

  getStoreDate(store: Store): string {
    return store.created_date ? this.formatDate(store.created_date) : 'Date unavailable';
  }

  formatDate(date: string): string {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return 'Date unavailable';
    return value.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }
}
