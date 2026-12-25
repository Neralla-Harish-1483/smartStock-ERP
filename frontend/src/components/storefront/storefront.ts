import { CommonModule, ViewportScroller } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CustomerStoreOrder,
  StoreCustomerSession,
  StorefrontCatalog,
  StorefrontProduct,
  StorefrontService,
} from '../../services/storefront/storefront.service';

interface CartItem {
  product: StorefrontProduct;
  quantity: number;
}

@Component({
  selector: 'app-storefront',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './storefront.html',
  styleUrls: [
    './storefront.css',
    './storefront-categories.css',
    './storefront-customer.css',
  ],
})
export class Storefront implements OnInit {
  categoryView: 'shop' | 'categories' | 'cart' | 'account' = 'shop';
  storeCode = '';
  catalog: StorefrontCatalog | null = null;
  cart: CartItem[] = [];
  searchText = '';
  selectedCategory = 'All';
  loading = true;
  submitting = false;
  showCheckout = false;
  errorMessage = '';
  confirmation = '';
  customerName = '';
  customerMobile = '';
  customerEmail = '';
  customerSession: StoreCustomerSession | null = null;
  accountOrders: CustomerStoreOrder[] = [];
  accountMode: 'login' | 'register' = 'login';
  accountName = '';
  accountMobile = '';
  accountPassword = '';
  accountError = '';
  accountLoading = false;
  accountMenuOpen = false;
  fulfillmentChoice: 'PICKUP_NOW' | 'SCHEDULED_PICKUP' | 'DELIVERY' = 'PICKUP_NOW';
  scheduledForLocal = '';
  deliveryAddress = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly storefrontService: StorefrontService,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly viewportScroller: ViewportScroller,
    private readonly destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.storeCode = this.route.snapshot.paramMap.get('storeCode') ?? '';
    this.restoreCustomerSession();
    if (!this.storeCode) {
      this.loading = false;
      this.errorMessage = 'A store code is required to open this shop.';
      return;
    }

    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((fragment) => this.applyFragment(fragment));

    this.storefrontService.getPublicCatalog(this.storeCode).subscribe({
      next: (catalog) => {
        this.catalog = catalog;
        this.loading = false;
        this.changeDetector.markForCheck();
        if (this.route.snapshot.fragment?.startsWith('category:')) {
          requestAnimationFrame(() => this.viewportScroller.scrollToAnchor('products'));
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.detail || 'Unable to load this store.';
        this.changeDetector.markForCheck();
      },
    });
  }

  get visibleProducts(): StorefrontProduct[] {
    const query = this.searchText.trim().toLowerCase();
    return (this.catalog?.products ?? []).filter((product) => {
      const matchesCategory =
        this.selectedCategory === 'All' ||
        product.category_name === this.selectedCategory;
      const matchesQuery =
        !query ||
        product.product_name.toLowerCase().includes(query) ||
        product.category_name.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }

  get featuredProducts(): StorefrontProduct[] {
    return this.shelfProducts
      .filter((product) => product.featured)
      .slice(0, 8);
  }

  get bestSellerProducts(): StorefrontProduct[] {
    return this.shelfProducts
      .filter((product) => (product.units_sold ?? 0) > 0)
      .sort((a, b) => (b.units_sold ?? 0) - (a.units_sold ?? 0))
      .slice(0, 8);
  }

  get recentlyAddedProducts(): StorefrontProduct[] {
    return [...this.shelfProducts]
      .filter((product) => !!product.created_at)
      .sort(
        (a, b) =>
          new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime(),
      )
      .slice(0, 8);
  }

  private get shelfProducts(): StorefrontProduct[] {
    const query = this.searchText.trim().toLowerCase();
    return (this.catalog?.products ?? []).filter(
      (product) =>
        (this.selectedCategory === 'All' ||
          product.category_name === this.selectedCategory) &&
        (!query ||
          product.product_name.toLowerCase().includes(query) ||
          product.category_name.toLowerCase().includes(query)),
    );
  }

  openShop(event: Event): void {
    event.preventDefault();
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: 'products',
    });
  }

  openCategories(event: Event): void {
    event.preventDefault();
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: 'categories',
    });
  }

  openOrders(event: Event): void {
    event.preventDefault();
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: 'account',
    });
  }

  openCart(): void {
    void this.router.navigate([], { relativeTo: this.route, fragment: 'cart' });
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    if (!this.customerSession) {
      this.openAccount();
      return;
    }
    this.accountMenuOpen = !this.accountMenuOpen;
  }

  openAccount(): void {
    this.accountMenuOpen = false;
    void this.router.navigate([], { relativeTo: this.route, fragment: 'account' });
  }

  @HostListener('document:click')
  closeProfileMenu(): void {
    this.accountMenuOpen = false;
  }

  submitAccount(): void {
    this.accountError = '';
    this.accountLoading = true;
    const request = this.accountMode === 'register'
      ? this.storefrontService.registerStoreCustomer({
          display_name: this.accountName.trim(),
          mobile: this.accountMobile.trim(),
          password: this.accountPassword,
        })
      : this.storefrontService.loginStoreCustomer({
          mobile: this.accountMobile.trim(),
          password: this.accountPassword,
        });
    request.subscribe({
      next: (session) => {
        this.saveCustomerSession(session);
        this.accountLoading = false;
        this.accountPassword = '';
        this.loadAccountOrders();
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.accountLoading = false;
        this.accountError = error.error?.detail || 'Unable to sign in right now.';
        this.changeDetector.markForCheck();
      },
    });
  }

  logoutCustomer(): void {
    this.accountMenuOpen = false;
    localStorage.removeItem(this.customerSessionKey);
    this.customerSession = null;
    this.accountOrders = [];
    this.accountMode = 'login';
    this.changeDetector.markForCheck();
  }

  private get customerSessionKey(): string {
    return `store-customer-session:${this.storeCode}`;
  }

  private restoreCustomerSession(): void {
    if (!this.storeCode) return;
    try {
      const raw = localStorage.getItem(this.customerSessionKey);
      this.customerSession = raw ? JSON.parse(raw) as StoreCustomerSession : null;
      if (this.customerSession) {
        this.customerName = this.customerSession.customer.display_name;
        this.customerMobile = this.customerSession.customer.mobile;
      }
    } catch {
      this.customerSession = null;
      localStorage.removeItem(this.customerSessionKey);
    }
  }

  private saveCustomerSession(session: StoreCustomerSession): void {
    this.customerSession = session;
    this.customerName = session.customer.display_name;
    this.customerMobile = session.customer.mobile;
    localStorage.setItem(this.customerSessionKey, JSON.stringify(session));
  }

  private loadAccountOrders(): void {
    if (!this.customerSession) return;
    this.storefrontService.getStoreCustomerOrders(this.storeCode, this.customerSession.access_token).subscribe({
      next: (response) => {
        this.accountOrders = response.data;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        if (error.status === 401) this.logoutCustomer();
        this.accountError = error.error?.detail || 'Could not load your orders.';
        this.changeDetector.markForCheck();
      },
    });
  }

  showAllProducts(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: 'products',
    });
  }

  selectCategory(category: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: `category:${category}`,
    });
  }

  get cartCount(): number {
    return this.cart.reduce((total, item) => total + item.quantity, 0);
  }

  get cartTotal(): number {
    return this.cart.reduce(
      (total, item) => total + item.product.selling_price * item.quantity,
      0,
    );
  }

  getCartQuantity(productId: number): number {
    return this.cart.find((item) => item.product.product_id === productId)?.quantity ?? 0;
  }

  addToCart(product: StorefrontProduct): void {
    if (product.available_quantity <= 0 || !this.canOrder) return;
    const existing = this.cart.find((item) => item.product.product_id === product.product_id);
    if (existing) {
      if (existing.quantity < product.available_quantity) existing.quantity += 1;
      return;
    }
    this.cart = [...this.cart, { product, quantity: 1 }];
  }

  changeQuantity(productId: number, amount: number): void {
    const item = this.cart.find((line) => line.product.product_id === productId);
    if (!item) return;
    const nextQuantity = item.quantity + amount;
    if (nextQuantity <= 0) {
      this.cart = this.cart.filter((line) => line.product.product_id !== productId);
      if (!this.cart.length) this.showCheckout = false;
      return;
    }
    if (nextQuantity <= item.product.available_quantity) item.quantity = nextQuantity;
  }

  get canOrder(): boolean {
    return !!this.catalog?.store.accept_online_orders &&
      (!!this.catalog?.store.pickup_available || !!this.catalog?.store.delivery_available);
  }

  get estimatedDeliveryFee(): number {
    if (this.fulfillmentChoice !== 'DELIVERY' || !this.catalog) return 0;
    const freeAbove = this.catalog.store.free_delivery_above || 0;
    return freeAbove > 0 && this.cartTotal >= freeAbove
      ? 0
      : this.catalog.store.delivery_charge || 0;
  }

  get checkoutTotal(): number {
    return this.cartTotal + this.estimatedDeliveryFee;
  }

  get scheduleMinimum(): string {
    const date = new Date(Date.now() + 30 * 60 * 1000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  }

  getProductIcon(product: StorefrontProduct): string {
    const category = product.category_name.toLowerCase();
    if (category.includes('ice cream') || category.includes('frozen')) return '🍦';
    if (category.includes('dairy')) return '🥛';
    if (category.includes('grocery')) return '🌾';
    if (category.includes('snack')) return '🍿';
    if (category.includes('beverage')) return '🥤';
    if (category.includes('chocolate')) return '🍫';
    if (category.includes('household')) return '🧴';
    return '🛍️';
  }

  selectFulfillment(choice: 'PICKUP_NOW' | 'SCHEDULED_PICKUP' | 'DELIVERY'): void {
    this.fulfillmentChoice = choice;
    this.errorMessage = '';
  }

  beginCheckout(): void {
    this.errorMessage = '';
    this.fulfillmentChoice = this.catalog?.store.pickup_available ? 'PICKUP_NOW' : 'DELIVERY';
    this.scheduledForLocal = '';
    this.deliveryAddress = '';
    this.showCheckout = true;
  }

  formatOrderLabel(value: string | null | undefined): string {
    return (value || 'Not provided')
      .replace(/[_-]+/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  placeOrder(): void {
    if (!this.catalog || !this.canOrder || !this.cart.length || this.submitting) return;
    if (this.fulfillmentChoice === 'SCHEDULED_PICKUP' && !this.scheduledForLocal) return;
    if (this.fulfillmentChoice === 'DELIVERY' && !this.deliveryAddress.trim()) return;
    this.submitting = true;
    this.errorMessage = '';
    const scheduledFor = this.scheduledForLocal
      ? new Date(this.scheduledForLocal).toISOString()
      : undefined;
    this.storefrontService.placeCustomerOrder(this.storeCode, {
      customer_name: this.customerName.trim(),
      customer_mobile: this.customerMobile.trim(),
      customer_email: this.customerEmail.trim() || undefined,
      fulfillment_type: this.fulfillmentChoice === 'DELIVERY' ? 'DELIVERY' : 'PICKUP',
      scheduled_for: scheduledFor,
      delivery_address: this.fulfillmentChoice === 'DELIVERY' ? this.deliveryAddress.trim() : undefined,
      items: this.cart.map(({ product, quantity }) => ({
        product_id: product.product_id,
        quantity,
      })),
    }, this.customerSession?.access_token).subscribe({
      next: (response) => {
        this.confirmation = response.order_number;
        this.cart = [];
        this.showCheckout = false;
        this.submitting = false;
        if (this.customerSession) this.loadAccountOrders();
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.submitting = false;
        this.errorMessage = error.error?.detail || 'Unable to place your order.';
        this.changeDetector.markForCheck();
      },
    });
  }

  formatPrice(value: number): string {
    return value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  getCategoryIcon(categoryName: string): string {
    const category = categoryName.toLowerCase();
    if (category.includes('beverage') || category.includes('drink')) return '🥤';
    if (category.includes('dairy')) return '🥛';
    if (category.includes('grocery')) return '🌾';
    if (category.includes('snack')) return '🍿';
    if (category.includes('electronic') || category.includes('mobile')) return '📱';
    if (category.includes('laptop') || category.includes('computer')) return '💻';
    if (category.includes('tablet')) return '📟';
    return '🛍️';
  }

  private applyFragment(fragment: string | null): void {
    if (fragment === 'categories') {
      this.categoryView = 'categories';
      this.selectedCategory = 'All';
    } else if (fragment === 'cart') {
      this.categoryView = 'cart';
    } else if (fragment === 'account' || fragment === 'orders') {
      this.categoryView = 'account';
      this.selectedCategory = 'All';
      if (this.customerSession) this.loadAccountOrders();
    } else if (fragment?.startsWith('category:')) {
      this.categoryView = 'shop';
      this.selectedCategory = fragment.slice('category:'.length);
    } else {
      this.categoryView = 'shop';
      this.selectedCategory = 'All';
    }
    this.changeDetector.markForCheck();

    requestAnimationFrame(() => {
      if (
        fragment === 'products' ||
        fragment?.startsWith('category:')
      ) {
        this.viewportScroller.scrollToAnchor('products');
      } else {
        this.viewportScroller.scrollToPosition([0, 0]);
      }
    });
  }
}
