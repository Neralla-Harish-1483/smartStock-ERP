import { Locator } from '../pharmacy/locator';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import * as QRCode from 'qrcode';
import { CurrentUser } from '../../interfaces/currentUser';
import {
  CustomerStoreOrder,
  CatalogImportResult,
  StoreCustomerSummary,
  StoreInventoryProduct,
  StoreOrderSummary,
  StoreReport,
  StoreSettings,
  StoreSummary,
  StorefrontCatalog,
  StorefrontService,
  CreateStoreProductPayload,
  StoreProductPayload,
} from '../../services/storefront/storefront.service';

type StorePage = 'products' | 'categories' | 'inventory' | 'orders' | 'customers' | 'reports' | 'qr' | 'settings';

interface InventoryDraft {
  stock: number;
  reorder: number;
  saving: boolean;
}

interface ProductDraft extends CreateStoreProductPayload {
  opening_stock: number;
  reorder_level: number;
  current_stock: number | null;
  image_file: File | null;
}

interface CategoryDraft {
  category_name: string;
  description: string;
}

@Component({
  selector: 'app-store-owner-management',
  imports: [CommonModule, FormsModule, RouterLink, MatButtonModule, MatIconModule, Locator],
  templateUrl: './store-owner-management.html',
  styleUrl: './store-owner-management.css',
})
export class StoreOwnerManagement implements OnInit {
  readonly page: StorePage;
  readonly pageTitles: Record<StorePage, string> = {
    products: 'Products',
    categories: 'Categories',
    inventory: 'Inventory',
    orders: 'Orders',
    customers: 'Customers',
    reports: 'Reports',
    qr: 'QR Management',
    settings: 'Shop settings',
  };
  stores: StoreSummary[] = [];
  storeCode = '';
  catalog: StorefrontCatalog | null = null;
  inventory: StoreInventoryProduct[] = [];
  inventoryDrafts: Record<number, InventoryDraft> = {};
  customers: StoreCustomerSummary[] = [];
  expandedCustomerMobile = '';
  customerOrders: CustomerStoreOrder[] = [];
  customerOrdersLoading = false;
  customerOrdersError = '';
  orders: StoreOrderSummary[] = [];
  expandedOrderId: number | null = null;
  expandedOrderDetails: CustomerStoreOrder | null = null;
  orderDetailsLoading = false;
  orderDetailsError = '';
  pendingOrderAction: { order: StoreOrderSummary; status: 'COMPLETED' | 'CANCELLED'; method?: 'CASH' | 'UPI' } | null = null;
  orderActionSaving = false;
  orderActionError = '';
  report: StoreReport | null = null;
  settings: StoreSettings | null = null;
  qrCodeUrl = '';
  storeUrl = '';
  searchText = '';
  stockFilter = 'all';
  days = 7;
  loading = true;
  saving = false;
  errorMessage = '';
  successMessage = '';
  productEditorOpen = false;
  private previewFile: File | null = null;
  private previewUrl: string | null = null;
  viewingProduct = false;
  editingProductId: number | null = null;
  productDraft = this.emptyProductDraft();
  saveAndAddAnotherProduct = false;
  categoryEditorOpen = false;
  viewingCategory = false;
  editingCategoryId: number | null = null;
  categoryDraft: CategoryDraft = this.emptyCategoryDraft();
  saveAndAddAnotherCategory = false;
  selectedCategory: StorefrontCatalog['categories'][number] | null = null;
  catalogImporting = false;

  constructor(
    route: ActivatedRoute,
    readonly storefrontService: StorefrontService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    this.page = route.snapshot.data['storePage'] as StorePage;
  }

  ngOnInit(): void {
    if (!this.hasOwnerSession()) {
      this.router.navigate(['/login']);
      return;
    }
    this.storefrontService.getMyStores().subscribe({
      next: ({ data }) => {
        this.stores = data;
        this.storeCode = this.storefrontService.selectBranch(data);
        if (this.storeCode) this.loadPage();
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

  selectStore(): void {
    this.storefrontService.selectBranch(this.stores, this.storeCode);
    this.catalog = null;
    this.inventory = [];
    this.customers = [];
    this.orders = [];
    this.report = null;
    this.settings = null;
    this.productEditorOpen = false;
    this.categoryEditorOpen = false;
    this.loadPage();
  }

  loadPage(): void {
    if (!this.storeCode) return;
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    const fail = (error: { error?: { detail?: string } }) => {
      this.loading = false;
      this.errorMessage = error.error?.detail || `Unable to load ${this.pageTitles[this.page].toLowerCase()}.`;
      this.changeDetector.markForCheck();
    };
    switch (this.page) {
      case 'products':
      case 'categories':
        this.storefrontService.getOwnerCatalog(this.storeCode).subscribe({
          next: (data) => {
            this.catalog = data;
            this.loading = false;
            this.changeDetector.markForCheck();
          },
          error: fail,
        });
        break;
      case 'inventory':
        this.storefrontService.getInventory(this.storeCode).subscribe({
          next: (data) => {
            this.inventory = data.products;
            this.inventoryDrafts = Object.fromEntries(
              data.products.map((item) => [item.product_id, {
                stock: item.stock_quantity,
                reorder: item.reorder_level,
                saving: false,
              }]),
            );
            this.loading = false;
            this.changeDetector.markForCheck();
          },
          error: fail,
        });
        break;
      case 'customers':
        this.storefrontService.getCustomers(this.storeCode).subscribe({
          next: ({ data }) => {
            this.customers = data;
            this.loading = false;
            this.changeDetector.markForCheck();
          },
          error: fail,
        });
        break;
      case 'orders':
        this.loadOrders(fail);
        break;
      case 'reports':
        this.loadReport(fail);
        break;
      case 'qr':
        this.loadQr(fail);
        break;
      case 'settings':
        this.storefrontService.getSettings(this.storeCode).subscribe({
          next: (data) => {
            this.settings = { ...data };
            this.loading = false;
            this.changeDetector.markForCheck();
          },
          error: fail,
        });
        break;
    }
  }

  setPeriod(days: number): void {
    this.days = days;
    this.loadReport((error) => {
      this.loading = false;
      this.errorMessage = error.error?.detail || 'Unable to load the sales report.';
      this.changeDetector.markForCheck();
    });
  }

  private loadReport(
    fail: (error: { error?: { detail?: string } }) => void,
  ): void {
    this.loading = true;
    this.storefrontService.getReports(this.storeCode, this.days).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: fail,
    });
  }

  get products() {
    const query = this.searchText.trim().toLowerCase();
    return (this.catalog?.products ?? []).filter((product) =>
      !query ||
      product.product_name.toLowerCase().includes(query) ||
      (product.barcode ?? '').toLowerCase().includes(query),
    );
  }

  get categories() {
    const query = this.searchText.trim().toLowerCase();
    return (this.catalog?.categories ?? []).filter((category) =>
      category.name.toLowerCase().includes(query),
    );
  }

  get isCatalogEditor(): boolean {
    return (this.page === 'products' && this.productEditorOpen)
      || (this.page === 'categories' && this.categoryEditorOpen);
  }

  startNewProduct(): void {
    this.editingProductId = null;
    this.viewingProduct = false;
    this.productDraft = this.emptyProductDraft();
    this.productEditorOpen = true;
    this.errorMessage = '';
  }

  editProduct(product: StorefrontCatalog['products'][number]): void {
    this.viewingProduct = false;
    this.editingProductId = product.product_id;
    this.productDraft = {
      product_name: product.product_name,
      category_id: product.category_id,
      barcode: product.barcode ?? null,
      description: product.description ?? '',
      unit: product.unit ?? '',
      purchase_price: product.purchase_price ?? null,
      selling_price: product.selling_price,
      mrp: product.mrp,
      gst_percentage: product.gst_percentage,
      tax_inclusive: product.tax_inclusive,
      available_online: product.available_online ?? true,
      image_url: product.image_url ?? null,
      opening_stock: 0,
      reorder_level: 0,
      current_stock: product.available_quantity,
      image_file: null,
    };
    this.productEditorOpen = true;
    this.errorMessage = '';
  }

  viewProduct(product: StorefrontCatalog['products'][number]): void {
    this.editProduct(product);
    this.viewingProduct = true;
  }

  closeProductEditor(): void {
    this.productEditorOpen = false;
    this.editingProductId = null;
    this.viewingProduct = false;
    this.saveAndAddAnotherProduct = false;
  }

  selectProductImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      this.errorMessage = 'Choose a JPG, PNG, WEBP, or GIF image.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'Product images must be 5 MB or smaller.';
      return;
    }
    this.productDraft.image_file = file;
    this.updateImagePreviewUrl(file);
    this.errorMessage = '';
  }

  getProductImagePreview(): string | null {
    if (this.productDraft.image_file) return this.updateImagePreviewUrl(this.productDraft.image_file);
    this.updateImagePreviewUrl(null);
    return this.storefrontService.imageUrl(this.productDraft.image_url);
  }

  removeProductImage(): void {
    this.productDraft.image_file = null;
    this.productDraft.image_url = null;
    this.updateImagePreviewUrl(null);
  }

  private updateImagePreviewUrl(file: File | null): string | null {
    if (this.previewFile === file) return this.previewUrl;
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewFile = file;
    this.previewUrl = file ? URL.createObjectURL(file) : null;
    return this.previewUrl;
  }

  resetProductForm(): void {
    if (this.editingProductId === null) {
      this.productDraft = this.emptyProductDraft();
      return;
    }
    const product = this.catalog?.products.find(
      (item) => item.product_id === this.editingProductId,
    );
    if (product) this.editProduct(product);
  }

  saveProduct(): void {
    if (this.saving || this.viewingProduct) return;
    const addAnother = this.saveAndAddAnotherProduct;
    this.saveAndAddAnotherProduct = false;
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    const productPayload = this.productPayload();
    const request = this.editingProductId === null
      ? this.storefrontService.createStoreProduct(this.storeCode, {
        ...productPayload,
        opening_stock: this.productDraft.opening_stock,
        reorder_level: this.productDraft.reorder_level,
      }, this.productDraft.image_file)
      : this.storefrontService.updateStoreProduct(
        this.storeCode,
        this.editingProductId,
        productPayload,
        this.productDraft.image_file,
      );
    request.subscribe({
      next: () => {
        const wasNewProduct = this.editingProductId === null;
        this.saving = false;
        if (addAnother) {
          this.editingProductId = null;
          this.productDraft = this.emptyProductDraft();
          this.productEditorOpen = true;
        } else {
          this.closeProductEditor();
        }
        this.loadPage();
        this.successMessage = wasNewProduct ? 'Product added.' : 'Product updated.';
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.detail || 'Unable to save this product.';
        this.changeDetector.markForCheck();
      },
    });
  }

  importProductsFromExcel(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.importCatalogFile(file, 'products');
  }

  importCategoriesFromExcel(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.importCatalogFile(file, 'categories');
  }

  private async importCatalogFile(file: File, kind: 'products' | 'categories'): Promise<void> {
    if (this.catalogImporting) return;
    this.catalogImporting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.changeDetector.markForCheck();
    try {
      const response = kind === 'products'
        ? await firstValueFrom(this.storefrontService.importStoreProducts(this.storeCode, file))
        : await firstValueFrom(this.storefrontService.importStoreCategories(this.storeCode, file));
      this.loadPage();
      this.successMessage = `Imported ${response.data.imported} of ${response.data.total_rows} ${kind}.`;
      this.errorMessage = this.formatImportErrors(response.data);
    } catch (error) {
      const requestError = error as { error?: { detail?: string } };
      this.errorMessage = requestError.error?.detail || `Unable to import ${kind} from this Excel file.`;
    } finally {
      this.catalogImporting = false;
      this.changeDetector.markForCheck();
    }
  }

  downloadProductImportTemplate(): void {
    this.downloadCatalogTemplate('products');
  }

  downloadCategoryImportTemplate(): void {
    this.downloadCatalogTemplate('categories');
  }

  private downloadCatalogTemplate(kind: 'products' | 'categories'): void {
    const request = kind === 'products'
      ? this.storefrontService.getStoreProductImportTemplate(this.storeCode)
      : this.storefrontService.getStoreCategoryImportTemplate(this.storeCode);
    request.subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `store_${kind}_template.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error) => {
        this.errorMessage = error.error?.detail || `Unable to download the ${kind} template.`;
        this.changeDetector.markForCheck();
      },
    });
  }

  private formatImportErrors(result: CatalogImportResult): string {
    if (!result.errors.length) return '';
    const messages = result.errors.slice(0, 12).map((error) => `Row ${error.row}: ${error.detail}`);
    const remaining = result.errors.length - messages.length;
    return `Some rows were skipped. ${messages.join(' | ')}${remaining > 0 ? ` | and ${remaining} more` : ''}`;
  }

  deleteProduct(product: StorefrontCatalog['products'][number]): void {
    if (!window.confirm(`Delete "${product.product_name}" from this store?`)) return;
    this.errorMessage = '';
    this.storefrontService.deleteStoreProduct(this.storeCode, product.product_id).subscribe({
      next: () => {
        this.loadPage();
        this.successMessage = 'Product removed from this store.';
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.errorMessage = error.error?.detail || 'Unable to delete this product.';
        this.changeDetector.markForCheck();
      },
    });
  }

  startNewCategory(): void {
    this.editingCategoryId = null;
    this.viewingCategory = false;
    this.categoryDraft = this.emptyCategoryDraft();
    this.categoryEditorOpen = true;
    this.errorMessage = '';
  }

  editCategory(category: StorefrontCatalog['categories'][number]): void {
    if (category.store_category_id == null) return;
    this.viewingCategory = false;
    this.selectedCategory = category;
    this.editingCategoryId = category.store_category_id;
    this.categoryDraft = {
      category_name: category.name,
      description: category.description ?? '',
    };
    this.categoryEditorOpen = true;
    this.errorMessage = '';
  }

  viewCategory(category: StorefrontCatalog['categories'][number]): void {
    this.editCategory(category);
    this.viewingCategory = true;
  }

  closeCategoryEditor(): void {
    this.categoryEditorOpen = false;
    this.editingCategoryId = null;
    this.viewingCategory = false;
    this.saveAndAddAnotherCategory = false;
  }

  resetCategoryForm(): void {
    if (this.editingCategoryId === null) {
      this.categoryDraft = this.emptyCategoryDraft();
      return;
    }
    const category = this.catalog?.categories.find(
      (item) => item.store_category_id === this.editingCategoryId,
    );
    if (category) this.editCategory(category);
  }

  saveCategory(): void {
    if (this.saving || this.viewingCategory) return;
    const addAnother = this.saveAndAddAnotherCategory;
    this.saveAndAddAnotherCategory = false;
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    const request = this.editingCategoryId === null
      ? this.storefrontService.createStoreCategory(this.storeCode, this.categoryDraft)
      : this.storefrontService.updateStoreCategory(
        this.storeCode,
        this.editingCategoryId,
        this.categoryDraft,
      );
    request.subscribe({
      next: () => {
        const wasNewCategory = this.editingCategoryId === null;
        this.saving = false;
        if (addAnother) {
          this.editingCategoryId = null;
          this.categoryDraft = this.emptyCategoryDraft();
          this.categoryEditorOpen = true;
        } else {
          this.closeCategoryEditor();
        }
        this.loadPage();
        this.successMessage = wasNewCategory ? 'Category added.' : 'Category updated.';
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.detail || 'Unable to save this category.';
        this.changeDetector.markForCheck();
      },
    });
  }

  deleteCategory(category: StorefrontCatalog['categories'][number]): void {
    if (category.store_category_id == null) return;
    if (!window.confirm(`Delete the "${category.name}" category from this store?`)) return;
    this.errorMessage = '';
    this.storefrontService.deleteStoreCategory(this.storeCode, category.store_category_id).subscribe({
      next: () => {
        this.loadPage();
        this.successMessage = 'Category deleted.';
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.errorMessage = error.error?.detail || 'Unable to delete this category.';
        this.changeDetector.markForCheck();
      },
    });
  }

  readonly locators = viewChildren(Locator);

  get filteredInventory(): StoreInventoryProduct[] {
    const query = this.searchText.trim().toLowerCase();
    return this.inventory.filter((product) => {
      const matchesQuery =
        (product.medicine_generic ?? '').toLowerCase().includes(query) ||
        !query ||
        product.product_name.toLowerCase().includes(query) ||
        (product.barcode ?? '').toLowerCase().includes(query);
      const matchesStock =
        this.stockFilter === 'all' ||
        (this.stockFilter === 'low' && product.status === 'LOW STOCK') ||
        (this.stockFilter === 'out' && product.status === 'OUT OF STOCK');
      return matchesQuery && matchesStock;
    });
  }

  get lowStockCount(): number {
    return this.inventory.filter((item) => item.status === 'LOW STOCK').length;
  }

  get outOfStockCount(): number {
    return this.inventory.filter((item) => item.status === 'OUT OF STOCK').length;
  }

  get stockValue(): number {
    return this.inventory.reduce((total, item) => total + item.stock_value, 0);
  }

  saveInventory(product: StoreInventoryProduct): void {
    const draft = this.inventoryDrafts[product.product_id];
    if (!draft || draft.saving) return;
    draft.saving = true;
    this.errorMessage = '';
    this.storefrontService.updateInventory(this.storeCode, product.product_id, {
      stock_quantity: Number(draft.stock),
      reorder_level: Number(draft.reorder),
    }).subscribe({
      next: () => {
        draft.saving = false;
        this.loadPage();
      },
      error: (error) => {
        draft.saving = false;
        this.errorMessage = error.error?.detail || 'Unable to update this stock item.';
        this.changeDetector.markForCheck();
      },
    });
  }

  private loadOrders(
    fail: (error: { error?: { detail?: string } }) => void,
  ): void {
    this.storefrontService.getOrders(this.storeCode).subscribe({
      next: ({ data }) => {
        this.orders = data;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: fail,
    });
  }

  toggleOrderDetails(order: StoreOrderSummary): void {
    if (this.expandedOrderId === order.order_id) {
      this.expandedOrderId = null;
      this.expandedOrderDetails = null;
      this.orderDetailsError = '';
      return;
    }
    this.expandedOrderId = order.order_id;
    this.expandedOrderDetails = null;
    this.orderDetailsLoading = true;
    this.orderDetailsError = '';
    this.storefrontService.getOwnerOrderDetails(this.storeCode, order.order_id).subscribe({
      next: ({ data }) => {
        if (this.expandedOrderId !== order.order_id) return;
        this.expandedOrderDetails = data;
        this.orderDetailsLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        if (this.expandedOrderId !== order.order_id) return;
        this.orderDetailsLoading = false;
        this.orderDetailsError = error.error?.detail || 'Unable to load products for this order.';
        this.changeDetector.markForCheck();
      },
    });
  }

  toggleCustomerOrders(customer: StoreCustomerSummary): void {
    if (this.expandedCustomerMobile === customer.customer_mobile) {
      this.expandedCustomerMobile = '';
      this.customerOrders = [];
      this.customerOrdersError = '';
      return;
    }
    this.expandedCustomerMobile = customer.customer_mobile;
    this.customerOrders = [];
    this.customerOrdersLoading = true;
    this.customerOrdersError = '';
    this.storefrontService.getOwnerCustomerOrders(this.storeCode, customer.customer_mobile).subscribe({
      next: ({ data }) => {
        if (this.expandedCustomerMobile !== customer.customer_mobile) return;
        this.customerOrders = data;
        this.customerOrdersLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.customerOrdersLoading = false;
        this.customerOrdersError = error.error?.detail || "Unable to load this customer's orders.";
        this.changeDetector.markForCheck();
      },
    });
  }

  customerOrderQuantity(order: CustomerStoreOrder): number {
    return order.items.reduce((quantity, item) => quantity + item.quantity, 0);
  }

  updateOrder(order: StoreOrderSummary, status: 'COMPLETED' | 'CANCELLED', method?: 'CASH' | 'UPI'): void {
    this.orderActionError = '';
    this.pendingOrderAction = { order, status, method };
  }

  closeOrderAction(): void {
    if (this.orderActionSaving) return;
    this.pendingOrderAction = null;
    this.orderActionError = '';
  }

  confirmOrderAction(): void {
    const action = this.pendingOrderAction;
    if (!action || this.orderActionSaving) return;
    this.orderActionSaving = true;
    this.orderActionError = '';
    this.storefrontService.updateOrderStatus(
      this.storeCode,
      action.order.order_id,
      action.status,
      action.method,
    ).subscribe({
      next: () => {
        this.orders = this.orders.map((order) => order.order_id === action.order.order_id
          ? {
              ...order,
              status: action.status,
              payment_status: action.status === 'COMPLETED' ? 'PAID' : order.payment_status,
              payment_method: action.status === 'COMPLETED' ? (action.method ?? order.payment_method) : order.payment_method,
            }
          : order);
        this.orderActionSaving = false;
        this.pendingOrderAction = null;
        this.successMessage = action.status === 'CANCELLED'
          ? `Order ${action.order.order_number} was cancelled.`
          : `Payment recorded for order ${action.order.order_number}.`;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.orderActionSaving = false;
        this.orderActionError = error.error?.detail || 'Unable to update this order.';
        this.changeDetector.markForCheck();
      },
    });
  }

  saveSettings(): void {
    if (!this.settings || this.saving) return;
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.storefrontService.updateSettings(this.storeCode, this.settings).subscribe({
      next: (data) => {
        this.settings = data;
        this.saving = false;
        this.successMessage = 'Shop settings saved.';
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.detail || 'Unable to save shop settings.';
        this.changeDetector.markForCheck();
      },
    });
  }

  private loadQr(fail: (error: { error?: { detail?: string } }) => void): void {
    this.storefrontService.getSettings(this.storeCode).subscribe({
      next: (settings) => {
        this.settings = settings;
        this.storeUrl = `${window.location.origin}/shop/${encodeURIComponent(this.storeCode)}`;
        QRCode.toDataURL(this.storeUrl, { width: 280, margin: 2 })
          .then((dataUrl) => {
            this.qrCodeUrl = dataUrl;
            this.loading = false;
            this.changeDetector.markForCheck();
          })
          .catch((error: unknown) => {
            this.loading = false;
            this.errorMessage = error instanceof Error
              ? `Unable to generate the store QR code: ${error.message}`
              : 'Unable to generate the store QR code.';
            this.changeDetector.markForCheck();
          });
      },
      error: fail,
    });
  }

  downloadQr(): void {
    const link = document.createElement('a');
    link.href = this.qrCodeUrl;
    link.download = `${this.storeCode}-store-qr.png`;
    link.click();
  }

  printPoster(): void {
    window.print();
  }

  async copyStoreUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.storeUrl);
      this.successMessage = 'Store link copied.';
      this.changeDetector.markForCheck();
    } catch {
      this.errorMessage = 'Unable to copy the store link. Copy it directly from the field.';
      this.changeDetector.markForCheck();
    }
  }

  exportReport(): void {
    if (!this.report) return;
    const rows = [
      ['Product', 'Quantity sold', 'Sales'],
      ...this.report.product_sales.map((item) => [
        item.product_name,
        String(item.quantity_sold),
        item.sales_total.toFixed(2),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.storeCode}-sales-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  formatPrice(value: number): string {
    return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private hasOwnerSession(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const user = jwtDecode<CurrentUser>(token);
      const roleName = (user.role_name ?? '').toUpperCase().replace(/_/g, ' ');
      return [1, 2, 3].includes(user.role_id) || roleName === 'SHOP OWNER' || roleName === 'STORE OWNER';
    } catch {
      return false;
    }
  }

  private emptyProductDraft(): ProductDraft {
    return {
      product_name: '',
      category_id: null,
      barcode: '',
      description: '',
      unit: '',
      purchase_price: null,
      selling_price: 0,
      mrp: null,
      gst_percentage: 0,
      tax_inclusive: false,
      available_online: true,
      image_url: null,
      opening_stock: 0,
      reorder_level: 0,
      current_stock: null,
      image_file: null,
    };
  }

  private productPayload(): StoreProductPayload {
    return {
      product_name: this.productDraft.product_name,
      category_id: this.productDraft.category_id,
      barcode: this.productDraft.barcode,
      description: this.productDraft.description,
      unit: this.productDraft.unit,
      purchase_price: this.productDraft.purchase_price,
      selling_price: this.productDraft.selling_price,
      mrp: this.productDraft.mrp,
      gst_percentage: this.productDraft.gst_percentage,
      tax_inclusive: this.productDraft.tax_inclusive,
      available_online: this.productDraft.available_online,
      image_url: this.productDraft.image_url,
    };
  }

  private emptyCategoryDraft(): CategoryDraft {
    return { category_name: '', description: '' };
  }
}
