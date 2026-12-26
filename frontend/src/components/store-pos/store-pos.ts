import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { CurrentUser } from '../../interfaces/currentUser';
import {
  StoreSummary,
  StorefrontCatalog,
  StorefrontProduct,
  StorefrontService,
} from '../../services/storefront/storefront.service';

interface BillLine {
  product: StorefrontProduct;
  quantity: number;
}

@Component({
  selector: 'app-store-pos',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './store-pos.html',
  styleUrl: './store-pos.css',
})
export class StorePos implements OnInit {
  stores: StoreSummary[] = [];
  storeCode = '';
  catalog: StorefrontCatalog | null = null;
  bill: BillLine[] = [];
  searchText = '';
  selectedCategory = 'All';
  customerName = '';
  customerMobile = '';
  discountAmount = 0;
  paymentMethod: 'CASH' | 'UPI' = 'CASH';
  loading = true;
  submitting = false;
  errorMessage = '';
  lastReceipt: { orderNumber: string; total: number } | null = null;

  constructor(
    private readonly storefrontService: StorefrontService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (!this.hasOwnerSession()) {
      this.router.navigate(['/login']);
      return;
    }
    this.storefrontService.getMyStores().subscribe({
      next: ({ data }) => {
        this.stores = data;
        this.storeCode = this.storefrontService.selectBranch(data);
        if (this.storeCode) this.loadCatalog();
        else this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.detail || 'Unable to load your stores.';
        this.changeDetector.markForCheck();
      },
    });
  }

  get products(): StorefrontProduct[] {
    const query = this.searchText.trim().toLowerCase();
    return (this.catalog?.products ?? []).filter((product) => {
      const categoryMatches =
        this.selectedCategory === 'All' ||
        product.category_name === this.selectedCategory;
      const queryMatches =
        !query ||
        product.product_name.toLowerCase().includes(query) ||
        (product.barcode ?? '').toLowerCase().includes(query);
      return categoryMatches && queryMatches;
    });
  }

  get subtotal(): number {
    return this.bill.reduce(
      (total, line) => total + line.product.selling_price * line.quantity,
      0,
    );
  }

  get taxTotal(): number {
    const discount = Math.min(Math.max(this.discountAmount || 0, 0), this.subtotal);
    const ratio = this.subtotal ? (this.subtotal - discount) / this.subtotal : 0;
    return this.bill.reduce((total, line) => {
      const discountedPrice =
        line.product.selling_price * line.quantity * ratio;
      const tax = line.product.tax_inclusive
        ? discountedPrice * line.product.gst_percentage /
          (100 + line.product.gst_percentage)
        : discountedPrice * line.product.gst_percentage / 100;
      return total + tax;
    }, 0);
  }

  get total(): number {
    const discount = Math.min(Math.max(this.discountAmount || 0, 0), this.subtotal);
    const exclusiveTax = this.bill.reduce((amount, line) => {
      if (line.product.tax_inclusive) return amount;
      const discountedPrice =
        line.product.selling_price *
        line.quantity *
        (this.subtotal ? (this.subtotal - discount) / this.subtotal : 0);
      return amount + discountedPrice * line.product.gst_percentage / 100;
    }, 0);
    return Math.max(this.subtotal - discount, 0) + exclusiveTax;
  }

  selectStore(): void {
    this.storefrontService.selectBranch(this.stores, this.storeCode);
    this.bill = [];
    this.catalog = null;
    this.loadCatalog();
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  addProduct(product: StorefrontProduct): void {
    if (product.available_quantity <= 0) return;
    const existing = this.bill.find((line) => line.product.product_id === product.product_id);
    if (existing) {
      if (existing.quantity < product.available_quantity) existing.quantity += 1;
      return;
    }
    this.bill = [...this.bill, { product, quantity: 1 }];
  }

  changeQuantity(productId: number, amount: number): void {
    const line = this.bill.find((item) => item.product.product_id === productId);
    if (!line) return;
    const nextQuantity = line.quantity + amount;
    if (nextQuantity <= 0) {
      this.bill = this.bill.filter((item) => item.product.product_id !== productId);
      return;
    }
    if (nextQuantity <= line.product.available_quantity) line.quantity = nextQuantity;
  }

  clearBill(): void {
    this.bill = [];
    this.customerName = '';
    this.customerMobile = '';
    this.discountAmount = 0;
  }

  charge(): void {
    if (!this.bill.length || !this.storeCode || this.submitting) return;
    this.submitting = true;
    this.errorMessage = '';
    const total = this.total;
    this.storefrontService.createPosBill(this.storeCode, {
      customer_name: this.customerName.trim() || undefined,
      customer_mobile: this.customerMobile.trim() || undefined,
      discount_amount: Math.min(Math.max(this.discountAmount || 0, 0), this.subtotal),
      payment_method: this.paymentMethod,
      items: this.bill.map(({ product, quantity }) => ({
        product_id: product.product_id,
        quantity,
      })),
    }).subscribe({
      next: (response) => {
        this.lastReceipt = { orderNumber: response.order_number, total: response.total_amount };
        this.clearBill();
        this.submitting = false;
        this.loadCatalog();
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.submitting = false;
        this.errorMessage = error.error?.detail || 'Unable to complete this bill.';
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

  getProductIcon(product: StorefrontProduct): string {
    const category = product.category_name.toLowerCase();
    if (category.includes('ice cream') || category.includes('frozen')) return '🍦';
    if (category.includes('dairy')) return '🥛';
    if (category.includes('grocery')) return '🌾';
    if (category.includes('snack')) return '🍿';
    if (category.includes('beverage')) return '🥤';
    if (category.includes('chocolate')) return '🍫';
    return '🛍️';
  }

  private loadCatalog(): void {
    if (this.storefrontService.pharmacy()) {
      this.router.navigate(['/store-billing']);
      return;
    }
    if (!this.storeCode) return;
    this.loading = true;
    this.errorMessage = '';
    this.storefrontService.getOwnerCatalog(this.storeCode).subscribe({
      next: (catalog) => {
        this.catalog = catalog;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.detail || 'Unable to load store products.';
        this.changeDetector.markForCheck();
      },
    });
  }

  private hasOwnerSession(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const user = jwtDecode<CurrentUser>(token);
      const roleName = (user.role_name ?? '').toUpperCase().replace(/_/g, ' ');
      return [1, 2, 3].includes(user.role_id) ||
        roleName === 'SHOP OWNER' ||
        roleName === 'STORE OWNER';
    } catch {
      return false;
    }
  }
}
