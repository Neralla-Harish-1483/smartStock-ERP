import { of } from 'rxjs';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, Input, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CustomerStoreOrder,
  CustomerDeliveryTracking,
  DeliveryQuote,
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
  readonly heroSlides = [
    {
      badge: 'Your neighborhood store',
      title: 'Good things',
      accent: 'close to home.',
      description: '',
    },
    {
      badge: 'Fresh picks for you',
      title: 'Find your',
      accent: 'everyday favourites.',
      description: 'Browse the products available at your local store.',
    },
    {
      badge: 'Easy local shopping',
      title: 'Your local shop,',
      accent: 'just a tap away.',
      description: 'Choose your products and add them to your basket online.',
    },
  ];
  activeHeroIndex = 0;
  readonly promoMessages = [
    'Local favourites, ready when you are',
    'Browse everyday essentials from your neighbourhood store',
    'Find your favourites and add them to your cart',
    'Discover more products from your local store',
  ];
  activePromoIndex = 0;
  categoryView: 'shop' | 'categories' | 'cart' | 'account' = 'shop';
  storeCode = '';
  @Input() initialCatalog?: StorefrontCatalog;
  catalog: StorefrontCatalog | null = null;
  selectedProduct: StorefrontProduct | null = null;
  cart: CartItem[] = [];
  searchText = '';
  searchSuggestionsOpen = false;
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
  deliveryLatitude: number | null = null;
  deliveryLongitude: number | null = null;
  locationMessage = '';
  deliveryQuote: DeliveryQuote | null = null;
  deliveryQuoteLoading = false;
  deliveryTracking: Record<string, CustomerDeliveryTracking> = {};
  confirmationDeliveryCode = '';
  confirmationTrackingHref = '';
  confirmationTotal = 0;
  guestTrackingOrderNumber = '';
  guestTrackingToken = '';
  guestDeliveryTracking: CustomerDeliveryTracking | null = null;
  private guestTrackingAutoScrolled = false;
  deliveryNotifications: Record<string, string> = {};
  private orderIdempotencyKey = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly storefrontService: StorefrontService,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly viewportScroller: ViewportScroller,
    private readonly destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    const promoTimer = window.setInterval(() => this.showNextPromo(), 4500);
    const heroTimer = window.setInterval(() => this.showNextHero(), 6500);
    this.destroyRef.onDestroy(() => window.clearInterval(promoTimer));
    this.destroyRef.onDestroy(() => window.clearInterval(heroTimer));
    const deliveryRefreshTimer = window.setInterval(() => this.refreshActiveDeliveryTracking(), 20000);
    this.destroyRef.onDestroy(() => window.clearInterval(deliveryRefreshTimer));
    this.storeCode = this.route.snapshot.paramMap.get('storeCode') ?? '';
    this.restoreCustomerSession();
    this.guestTrackingOrderNumber = this.route.snapshot.queryParamMap.get('delivery_order') || '';
    this.guestTrackingToken = this.route.snapshot.queryParamMap.get('delivery_token') || '';
    this.refreshGuestDeliveryTracking();
    if (!this.storeCode) {
      this.loading = false;
      this.errorMessage = 'A store code is required to open this shop.';
      return;
    }

    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((fragment) => this.applyFragment(fragment));

    const catalog$ = this.initialCatalog ? of(this.initialCatalog) : this.storefrontService.getPublicCatalog(this.storeCode);
    catalog$.subscribe({
      next: (catalog) => {
        this.catalog = {
          ...catalog,
          products: catalog.products.map((product) => ({
            ...product,
            image_url: this.storefrontService.imageUrl(product.image_url),
          })),
        };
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

  showNextPromo(): void {
    this.activePromoIndex = (this.activePromoIndex + 1) % this.promoMessages.length;
    this.changeDetector.markForCheck();
  }

  showPreviousPromo(): void {
    this.activePromoIndex =
      (this.activePromoIndex - 1 + this.promoMessages.length) % this.promoMessages.length;
  }

  showNextHero(): void {
    this.activeHeroIndex = (this.activeHeroIndex + 1) % this.heroSlides.length;
    this.changeDetector.markForCheck();
  }

  showPreviousHero(): void {
    this.activeHeroIndex =
      (this.activeHeroIndex - 1 + this.heroSlides.length) % this.heroSlides.length;
  }

  selectHeroSlide(index: number): void {
    this.activeHeroIndex = index;
  }

  openProductDetails(product: StorefrontProduct): void {
    this.selectedProduct = product;
  }

  closeProductDetails(): void {
    this.selectedProduct = null;
  }

  get visibleProducts(): StorefrontProduct[] {
    const query = this.searchText.trim().toLowerCase();
    const products = (this.catalog?.products ?? []).filter((product) => {
      const matchesCategory =
        this.selectedCategory === 'All' ||
        product.category_name === this.selectedCategory;
      const matchesQuery =
        !query ||
        product.product_name.toLowerCase().includes(query) ||
        product.category_name.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
    if (query) return products;

    const shelfIds = new Set([
      ...this.featuredProducts,
      ...this.bestSellerProducts,
      ...this.recentlyAddedProducts,
    ].map((product) => product.product_id));
    return products.filter((product) => !shelfIds.has(product.product_id));
  }

  get searchSuggestions(): StorefrontProduct[] {
    const query = this.searchText.trim().toLowerCase();
    if (!query) return [];
    return (this.catalog?.products ?? [])
      .filter((product) =>
        product.product_name.toLowerCase().includes(query) ||
        product.category_name.toLowerCase().includes(query),
      )
      .sort((a, b) => {
        const aStarts = a.product_name.toLowerCase().startsWith(query);
        const bStarts = b.product_name.toLowerCase().startsWith(query);
        return Number(bStarts) - Number(aStarts) ||
          a.product_name.localeCompare(b.product_name);
      })
      .slice(0, 8);
  }

  get featuredProducts(): StorefrontProduct[] {
    return this.shelfProducts
      .filter((product) => product.featured)
      .slice(0, 8);
  }

  get bestSellerProducts(): StorefrontProduct[] {
    const featuredIds = new Set(this.featuredProducts.map((product) => product.product_id));
    return this.shelfProducts
      .filter((product) =>
        !featuredIds.has(product.product_id) && (product.units_sold ?? 0) > 0,
      )
      .sort((a, b) => (b.units_sold ?? 0) - (a.units_sold ?? 0))
      .slice(0, 8);
  }

  get recentlyAddedProducts(): StorefrontProduct[] {
    const priorShelfIds = new Set([
      ...this.featuredProducts,
      ...this.bestSellerProducts,
    ].map((product) => product.product_id));
    return [...this.shelfProducts]
      .filter((product) =>
        !priorShelfIds.has(product.product_id) && !!product.created_at,
      )
      .sort(
        (a, b) =>
          new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime(),
      )
      .slice(0, 8);
  }

  private get shelfProducts(): StorefrontProduct[] {
    return (this.catalog?.products ?? []).filter(
      (product) =>
        (this.selectedCategory === 'All' ||
          product.category_name === this.selectedCategory),
    );
  }

  onSearchChanged(value: string): void {
    this.searchText = value;
    this.searchSuggestionsOpen = !!value.trim();
  }

  selectSearchSuggestion(product: StorefrontProduct): void {
    this.searchText = product.product_name;
    this.searchSuggestionsOpen = false;
    this.selectedCategory = 'All';
    this.categoryView = 'shop';
    void this.router.navigate([], {
      relativeTo: this.route,
      fragment: 'products',
    });
  }

  selectFirstSearchSuggestion(event: Event): void {
    const firstSuggestion = this.searchSuggestions[0];
    if (!firstSuggestion) return;
    event.preventDefault();
    this.selectSearchSuggestion(firstSuggestion);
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
    this.searchSuggestionsOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeProductDetailsOnEscape(): void {
    this.closeProductDetails();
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
        this.refreshActiveDeliveryTracking();
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        if (error.status === 401) this.logoutCustomer();
        this.accountError = error.error?.detail || 'Could not load your orders.';
        this.changeDetector.markForCheck();
      },
    });
  }

  locateDeliveryAddress(): void {
    if (!navigator.geolocation) {
      this.locationMessage = 'Location is not available in this browser.';
      return;
    }
    this.locationMessage = 'Getting your location…';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.deliveryLatitude = position.coords.latitude;
        this.deliveryLongitude = position.coords.longitude;
        this.locationMessage = 'Delivery pin saved. Checking the delivery fee…';
        this.deliveryQuoteLoading = true;
        this.storefrontService.getDeliveryQuote(this.storeCode, position.coords.latitude, position.coords.longitude, this.cartTotal).subscribe({
          next: (quote) => {
            this.deliveryQuote = quote;
            this.deliveryQuoteLoading = false;
            this.locationMessage = 'Delivery pin and live fee are ready. Your address is still used for the courier label.';
            this.changeDetector.markForCheck();
          },
          error: (error) => {
            this.deliveryQuote = null;
            this.deliveryQuoteLoading = false;
            this.locationMessage = error.error?.detail || 'Could not calculate a delivery fee. Try the location pin again.';
            this.changeDetector.markForCheck();
          },
        });
        this.changeDetector.markForCheck();
      },
      () => {
        this.locationMessage = 'Location permission was unavailable. Allow it and try again.';
        this.changeDetector.markForCheck();
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  private refreshActiveDeliveryTracking(): void {
    this.refreshGuestDeliveryTracking();
    const session = this.customerSession;
    if (!session) return;
    for (const order of this.accountOrders) {
      if (order.fulfillment_type !== 'DELIVERY' || ['COMPLETED', 'CANCELLED'].includes(order.status)) continue;
      this.storefrontService.getCustomerDeliveryTracking(this.storeCode, order.order_number, session.access_token).subscribe({
        next: (tracking) => {
          const previous = this.deliveryTracking[order.order_number]?.state;
          this.deliveryTracking = { ...this.deliveryTracking, [order.order_number]: tracking };
          if (previous && tracking.state && previous !== tracking.state) {
            this.deliveryNotifications = { ...this.deliveryNotifications, [order.order_number]: `Delivery update: ${this.trackingLabel(tracking.state)}.` };
          }
          this.changeDetector.markForCheck();
        },
      });
    }
  }

  private refreshGuestDeliveryTracking(): void {
    if (!this.guestTrackingOrderNumber || !this.guestTrackingToken || !this.storeCode) return;
    this.storefrontService.getGuestDeliveryTracking(this.storeCode, this.guestTrackingOrderNumber, this.guestTrackingToken).subscribe({
      next: (tracking) => {
        this.guestDeliveryTracking = tracking;
        if (!this.guestTrackingAutoScrolled) {
          this.guestTrackingAutoScrolled = true;
          requestAnimationFrame(() => this.viewportScroller.scrollToAnchor('guest-delivery-tracking'));
        }
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.guestDeliveryTracking = { available: false, state: 'LINK_EXPIRED' };
        this.changeDetector.markForCheck();
      },
    });
  }

  trackDelivery(order: CustomerStoreOrder): void {
    if (!this.customerSession) return;
    this.storefrontService.getCustomerDeliveryTracking(this.storeCode, order.order_number, this.customerSession.access_token).subscribe({
      next: (tracking) => {
        const previous = this.deliveryTracking[order.order_number]?.state;
        this.deliveryTracking = { ...this.deliveryTracking, [order.order_number]: tracking };
        if (previous && tracking.state && previous !== tracking.state) {
          this.deliveryNotifications = { ...this.deliveryNotifications, [order.order_number]: `Delivery update: ${this.trackingLabel(tracking.state)}.` };
        }
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.deliveryTracking = { ...this.deliveryTracking, [order.order_number]: { available: false, state: 'UNAVAILABLE' } };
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
    if (this.catalog.store.delivery_tracking_enabled && this.deliveryQuote) return this.deliveryQuote.customer_delivery_fee;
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
    this.deliveryLatitude = null;
    this.deliveryLongitude = null;
    this.locationMessage = '';
    this.deliveryQuote = null;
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
    if (this.fulfillmentChoice === 'DELIVERY' && this.catalog?.store.delivery_tracking_enabled && (this.deliveryLatitude === null || this.deliveryLongitude === null)) {
      this.errorMessage = 'Add a delivery location pin to continue.';
      return;
    }
    if (this.fulfillmentChoice === 'DELIVERY' && this.catalog?.store.delivery_tracking_enabled && !this.deliveryQuote) {
      this.errorMessage = 'Wait for the delivery fee preview before placing your order.';
      return;
    }
    this.submitting = true;
    this.orderIdempotencyKey ||= crypto.randomUUID();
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
      delivery_latitude: this.fulfillmentChoice === 'DELIVERY' ? this.deliveryLatitude ?? undefined : undefined,
      delivery_longitude: this.fulfillmentChoice === 'DELIVERY' ? this.deliveryLongitude ?? undefined : undefined,
      items: this.cart.map(({ product, quantity }) => ({
        product_id: product.product_id,
        quantity,
      })),
    }, this.customerSession?.access_token, this.orderIdempotencyKey).subscribe({
      next: (response) => {
        this.confirmation = response.order_number;
        this.confirmationDeliveryCode = response.delivery?.delivery_code || '';
        this.confirmationTrackingHref = '';
        if (response.delivery?.delivery_tracking_token) {
          const trackingUrl = new URL(window.location.href);
          trackingUrl.searchParams.set('delivery_order', response.order_number);
          trackingUrl.searchParams.set('delivery_token', response.delivery.delivery_tracking_token);
          this.confirmationTrackingHref = trackingUrl.toString();
        }
        this.confirmationTotal = response.total_amount;
        this.orderIdempotencyKey = '';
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

  trackingLabel(state?: string | null): string {
    return this.formatOrderLabel(state || 'Delivery requested');
  }

  trackingMapUrl(tracking?: CustomerDeliveryTracking | null): string {
    if (tracking?.latitude === null || tracking?.latitude === undefined || tracking.longitude === null || tracking.longitude === undefined) return '#';
    return `https://www.google.com/maps/search/?api=1&query=${tracking.latitude},${tracking.longitude}`;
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

  getCategoryPreviewImage(categoryName: string): string | null {
    const normalizedCategory = categoryName.trim().toLowerCase();
    return this.catalog?.products.find(
      (product) =>
        product.category_name.trim().toLowerCase() === normalizedCategory &&
        !!product.image_url,
    )?.image_url ?? null;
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
