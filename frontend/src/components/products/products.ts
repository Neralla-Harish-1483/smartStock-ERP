// products.component.ts
import { Component, OnInit, ChangeDetectorRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProductService } from '../../services/products/products';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { WarehouseService } from '../../services/warehouses/warehouses';

// ============================================
// INTERFACES
// ============================================
export interface Product {
  product_id?: number;
  product_name: string;
  product_code: string;
  sku: string;
  barcode: string;
  category_id: number | null;
  sub_category_id: number | null;
  brand: string;
  description: string;
  unit: string;
  weight: number | null;
  weight_unit: string;
  length: number | null;
  width: number | null;
  height: number | null;
  color: string;
  size: string;
  manufacturer: string;
  country_of_origin: string;
  opening_stock: number | null;
  minimum_stock: number | null;
  maximum_stock: number | null;
  reorder_level: number | null;
  reorder_quantity: number | null;
  purchase_price: number | null;
  selling_price: number | null;
  mrp: number | null;
  discount_percentage: number | null;
  discount_amount: number | null;
  currency: string;
  gst_applicable: boolean;
  gst_percentage: number | null;
  hsn_code: string;
  tax_inclusive: boolean;
  supplier_id: number | null;
  supplier_product_code: string;
  lead_time: number | null;
  available_online: boolean;
  featured_product: boolean;
  return_allowed: boolean;
  cash_on_delivery: boolean;
  home_delivery_available: boolean;
  search_keywords: string;
  display_order: number | null;
  status: 'active' | 'inactive';
  barcode_required: boolean;
  batch_required: boolean;
  expiry_required: boolean;
  manufacturing_date_required: boolean;
  serial_number_required: boolean;
  remarks: string;
  created_by?: string;
  created_date?: Date;
  modified_by?: string;
  modified_date?: Date;
  is_deleted?: boolean;
  tags: string[];
  product_images: (File | string)[];
  category_name?: string;
  sub_category_name?: string;
  supplier_name?: string;
  stock?: number;
}

export interface WarehouseProduct {
  warehouse_product_id: number;
  warehouse_id: number;
  product_id: number;
  product_name: string;
  product_code: string;
  sku: string;
  barcode: string;
  brand: string;
  category_name: string;
  unit: string;
  stock_quantity: number;
  minimum_stock: number;
  maximum_stock: number;
  reorder_level: number;
  is_active: boolean;
  created_date?: Date;
  selling_price?: number;
  mrp?: number;
  gst_percentage?: number;
}

export interface AvailableProduct {
  product_id: number;
  product_name: string;
  product_code: string;
  sku: string;
  barcode: string;
  brand: string;
  category_name: string;
  unit: string;
  selling_price: number;
  currency?: string;
}

interface Category {
  category_id: number;
  category_name: string;
}

interface SubCategory {
  category_name: string;
  category_id: number;
}

interface Supplier {
  supplier_id: number;
  supplier_name: string;
}

interface Unit {
  unit_id: number;
  unit_name: string;
}

interface GstRate {
  gst_rate_id: number;
  gst_label: string;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDividerModule,
    MatChipsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './products.html',
  styleUrls: ['./products.css']
})
export class Products implements OnInit, AfterViewInit {
  // ============================================
  // ROLE BASED CONFIG
  // ============================================
  
  get isWarehouseManager(): boolean {
    const currentUser = this.authService.currentUser();
    return currentUser?.role_id === 5;
  }

  get isAdmin(): boolean {
    const currentUser = this.authService.currentUser();
    const role = currentUser?.role_id;
    return role === 1 || role === 2 || role === 3;
  }

  // ============================================
  // VIEW MODE
  // ============================================
  viewMode: 'list' | 'add' | 'edit' = 'list';
  
  // ============================================
  // FORM DATA (Admin - Global Products)
  // ============================================
  product: Product = this.getDefaultProduct();
  
  // ============================================
  // UI STATE
  // ============================================
  isEditing = false;
  isLoading = false;
  isSaving = false;
  searchQuery = '';
  selectedStatus = 'all';
  selectedBrand: string = 'all';
  selectedCategory: string = 'all';
  
  // ============================================
  // PRODUCTS DATA (Admin)
  // ============================================
  products: Product[] = [];
  filteredProducts: Product[] = [];
  
  // ============================================
  // WAREHOUSE PRODUCTS DATA (Role 5)
  // ============================================
  warehouse: any = null;
  warehouseId: number | null = null;
  warehouseProducts: WarehouseProduct[] = [];
  filteredWarehouseProducts: WarehouseProduct[] = [];
  
  // Available Products for adding to warehouse
  availableProducts: AvailableProduct[] = [];
  filteredAvailableProducts: AvailableProduct[] = [];
  
  // Selection
  selectedProductIds: Set<number> = new Set();
  selectAll: boolean = false;
  
  // ============================================
  // ADD PRODUCTS MODAL
  // ============================================
  showAddModal: boolean = false;
  addModalSearch: string = '';
  addModalBrand: string = 'all';
  addModalCategory: string = 'all';
  selectedAvailableProducts: Set<number> = new Set();
  selectAllAvailable: boolean = false;
  isAddingProducts: boolean = false;

  // ============================================
  // DEACTIVATE MODAL
  // ============================================
  showDeactivateModal: boolean = false;
  productsToDeactivate: WarehouseProduct[] = [];
  isDeactivating: boolean = false;

  // ============================================
  // STATS (Role 5)
  // ============================================
  stats = {
    total: 0,
    active: 0,
    inactive: 0,
    lowStock: 0
  };

  // ============================================
  // FILTERS (Role 5)
  // ============================================
  brands: string[] = [];
  categories: string[] = [];

  // ============================================
  // PAGINATION
  // ============================================
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50, 100];
  currentPage: number = 0;
  totalItems: number = 0;
  displayedData: any[] = [];
  
  // Table columns for Admin
  adminDisplayedColumns: string[] = [
    'sno',
    'product_name',
    'sku',
    'category_name',
    'selling_price',
    'stock',
    'status',
    'actions'
  ];

  // Table columns for Warehouse Manager
  warehouseDisplayedColumns: string[] = [
    'select',
    'sno',
    'product_name',
    'sku',
    'brand',
    'category_name',
    'stock',
    'status',
    'actions'
  ];

  get displayedColumns(): string[] {
    return this.isWarehouseManager ? this.warehouseDisplayedColumns : this.adminDisplayedColumns;
  }

  // ============================================
  // SECTION TOGGLES (Admin Form)
  // ============================================
  sectionsExpanded = {
    productInfo: true,
    specifications: true,
    inventorySettings: true,
    pricingInfo: true,
    taxInfo: true,
    supplierInfo: true,
    marketplaceSettings: true,
    additionalInfo: true
  };

  // ============================================
  // DROPDOWN DATA (Admin Form)
  // ============================================
  categoriesData: Category[] = [];
  categoriesLoading = false;
  
  subCategories: SubCategory[] = [];
  subCategoriesLoading = false;
  
  suppliers: Supplier[] = [];
  suppliersLoading = false;
  
  units: Unit[] = [];
  unitsLoading = false;
  
  gstPercentages: GstRate[] = [];
  gstRatesLoading = false;

  isDropdownDataLoaded = false;

  // ============================================
  // STATIC OPTIONS
  // ============================================
  weightUnits = [
    { label: 'kg', value: 'kg' },
    { label: 'g', value: 'g' },
    { label: 'mg', value: 'mg' },
    { label: 'lb', value: 'lb' },
    { label: 'oz', value: 'oz' }
  ];

  sizes = [
    { label: 'XS', value: 'xs' },
    { label: 'S', value: 's' },
    { label: 'M', value: 'm' },
    { label: 'L', value: 'l' },
    { label: 'XL', value: 'xl' },
    { label: 'XXL', value: 'xxl' },
    { label: 'One Size', value: 'one_size' }
  ];

  countries = [
    { label: 'India', value: 'india' },
    { label: 'China', value: 'china' },
    { label: 'USA', value: 'usa' },
    { label: 'UK', value: 'uk' },
    { label: 'Germany', value: 'germany' },
    { label: 'Japan', value: 'japan' },
    { label: 'Vietnam', value: 'vietnam' },
    { label: 'Thailand', value: 'thailand' }
  ];

  currencies = [
    { label: 'Indian Rupee (₹)', value: 'INR' },
    { label: 'US Dollar ($)', value: 'USD' },
    { label: 'Euro (€)', value: 'EUR' },
    { label: 'British Pound (£)', value: 'GBP' }
  ];

  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];

  tagSuggestions = [
    'organic', 'fresh', 'premium', 'bulk', 'local',
    'imported', 'seasonal', 'best-seller', 'new-arrival',
    'eco-friendly', 'handmade', 'authentic', 'gluten-free',
    'sugar-free', 'vegan', 'non-veg', 'spicy', 'sweet'
  ];

  // ============================================
  // CONSTRUCTOR
  // ============================================
  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private authService: GetLoginFromTokenService,
    private productService: ProductService,
    private warehouseService: WarehouseService,
    private cdr: ChangeDetectorRef
  ) {}

  // ============================================
  // LIFECYCLE
  // ============================================
  ngOnInit(): void {
    if (this.isWarehouseManager) {
      this.loadWarehouseInfo();
    } else {
      this.loadAllDropdownData();
      this.loadProducts();
    }
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.paginator.page.subscribe(() => {
        this.updateDisplayedData();
      });
    }
    
    if (this.sort) {
      this.sort.sortChange.subscribe(() => {
        this.updateDisplayedData();
      });
    }
  }

  // ============================================
  // WAREHOUSE MANAGER: LOAD WAREHOUSE INFO
  // ============================================
  
  loadWarehouseInfo(): void {
    const currentUser = this.authService.currentUser();
    
    if (currentUser?.warehouse_id) {
      this.warehouseId = currentUser.warehouse_id;
      this.loadWarehouseDetails();
      this.loadWarehouseProducts();
    } else {
      this.snackBar.open('No warehouse assigned to you', 'Close', { duration: 3000 });
    }
  }

  loadWarehouseDetails(): void {
    if (!this.warehouseId) return;
    
    this.warehouseService.getWarehouseDetails(this.warehouseId).subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          this.warehouse = res.data.find((w: any) => w.warehouse_id === this.warehouseId);
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading warehouse details:', error);
      }
    });
  }

  // ============================================
  // WAREHOUSE MANAGER: LOAD PRODUCTS
  // ============================================
  
  loadWarehouseProducts(): void {
    if (!this.warehouseId) return;
    
    this.isLoading = true;
    this.cdr.detectChanges();
    
    this.productService.getWarehouseProducts(this.warehouseId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.status && res.data) {
          this.warehouseProducts = res.data.map((p: any) => ({
            ...p,
            is_active: p.is_active !== undefined ? p.is_active : true
          }));
          this.updateFilters();
          this.applyFilters();
          this.updateStats();
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'No products found in this warehouse', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading warehouse products:', error);
        this.snackBar.open('Error loading products. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  // ============================================
  // ADMIN: LOAD PRODUCTS
  // ============================================
  
  private loadProducts(): void {
    this.isLoading = true;
    
    this.productService.getProducts().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.status && res.data) {
          this.products = res.data.map((p: any) => ({
            ...p,
            product_images: p.product_images || [],
            tags: p.tags || []
          }));
          this.filteredProducts = [...this.products];
          this.totalItems = this.filteredProducts.length;
          this.updateDisplayedData();
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load products', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading products:', error);
        this.snackBar.open('Error loading products. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  // ============================================
  // WAREHOUSE MANAGER: FILTERS
  // ============================================
  
  updateFilters(): void {
    const brandSet = new Set<string>();
    const categorySet = new Set<string>();
    
    this.warehouseProducts.forEach(p => {
      if (p.brand) brandSet.add(p.brand);
      if (p.category_name) categorySet.add(p.category_name);
    });
    
    this.brands = Array.from(brandSet);
    this.categories = Array.from(categorySet);
  }

  applyFilters(): void {
    if (this.isWarehouseManager) {
      let filtered = [...this.warehouseProducts];
      
      // Search filter
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        filtered = filtered.filter(p => 
          p.product_name.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          (p.brand && p.brand.toLowerCase().includes(query)) ||
          (p.barcode && p.barcode.includes(query))
        );
      }
      
      // Status filter
      if (this.selectedStatus === 'active') {
        filtered = filtered.filter(p => p.is_active === true);
      } else if (this.selectedStatus === 'inactive') {
        filtered = filtered.filter(p => p.is_active === false);
      }
      
      // Brand filter
      if (this.selectedBrand !== 'all') {
        filtered = filtered.filter(p => p.brand === this.selectedBrand);
      }
      
      // Category filter
      if (this.selectedCategory !== 'all') {
        filtered = filtered.filter(p => p.category_name === this.selectedCategory);
      }
      
      this.filteredWarehouseProducts = filtered;
      this.totalItems = filtered.length;
    } else {
      // Admin filter
      this.filteredProducts = this.products.filter(product => {
        const matchesSearch = product.product_name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                             product.sku.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                             product.barcode.includes(this.searchQuery);
        const matchesStatus = this.selectedStatus === 'all' || product.status === this.selectedStatus;
        return matchesSearch && matchesStatus;
      });
      this.totalItems = this.filteredProducts.length;
    }
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
    
    this.updateDisplayedData();
    this.cdr.detectChanges();
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.selectedStatus = 'all';
    this.selectedBrand = 'all';
    this.selectedCategory = 'all';
    this.applyFilters();
  }

  // ============================================
  // PAGINATION
  // ============================================
  
  updateDisplayedData(): void {
    const data = this.isWarehouseManager ? this.filteredWarehouseProducts : this.filteredProducts;
    
    if (!data || data.length === 0) {
      this.displayedData = [];
      this.totalItems = 0;
      return;
    }

    const startIndex = this.paginator ? this.paginator.pageIndex * this.paginator.pageSize : 0;
    const pageSize = this.paginator ? this.paginator.pageSize : this.pageSize;
    const endIndex = Math.min(startIndex + pageSize, data.length);
    
    this.displayedData = data.slice(startIndex, endIndex);
    this.totalItems = data.length;
    
    if (this.paginator) {
      this.paginator.length = this.totalItems;
    }
    
    this.cdr.detectChanges();
  }

  // ============================================
  // WAREHOUSE MANAGER: STATS
  // ============================================
  
  updateStats(): void {
    this.stats.total = this.warehouseProducts.length;
    this.stats.active = this.warehouseProducts.filter(p => p.is_active).length;
    this.stats.inactive = this.warehouseProducts.filter(p => !p.is_active).length;
    this.stats.lowStock = this.warehouseProducts.filter(p => 
      p.is_active && p.stock_quantity <= (p.reorder_level || 0)
    ).length;
    this.cdr.detectChanges();
  }

  // ============================================
  // WAREHOUSE MANAGER: SELECTION
  // ============================================
  
  toggleSelectAll(): void {
    this.selectAll = !this.selectAll;
    const currentPageIds = this.displayedData
      .filter(p => (p as WarehouseProduct).is_active !== false)
      .map(p => (p as WarehouseProduct).warehouse_product_id)
      .filter(id => id !== undefined);
    
    if (this.selectAll) {
      currentPageIds.forEach(id => this.selectedProductIds.add(id));
    } else {
      currentPageIds.forEach(id => this.selectedProductIds.delete(id));
    }
    this.cdr.detectChanges();
  }

  toggleSelect(product: WarehouseProduct): void {
    const id = product.warehouse_product_id;
    if (this.selectedProductIds.has(id)) {
      this.selectedProductIds.delete(id);
    } else {
      this.selectedProductIds.add(id);
    }
    const currentPageIds = this.displayedData
      .filter(p => (p as WarehouseProduct).is_active !== false)
      .map(p => (p as WarehouseProduct).warehouse_product_id);
    this.selectAll = currentPageIds.every(id => this.selectedProductIds.has(id));
    this.cdr.detectChanges();
  }

  isSelected(product: WarehouseProduct): boolean {
    return this.selectedProductIds.has(product.warehouse_product_id);
  }

  getSelectedCount(): number {
    return this.selectedProductIds.size;
  }

  // ============================================
  // WAREHOUSE MANAGER: ADD PRODUCTS MODAL
  // ============================================
  
  openAddProductsModal(): void {
    if (!this.warehouseId) return;
    
    this.showAddModal = true;
    this.isLoading = true;
    this.selectedAvailableProducts = new Set();
    this.selectAllAvailable = false;
    this.addModalSearch = '';
    this.addModalBrand = 'all';
    this.addModalCategory = 'all';
    
    this.productService.getProducts().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.status && res.data) {
          this.availableProducts = res.data;
          this.filteredAvailableProducts = [...this.availableProducts];
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'No products available to add', 'Close', { duration: 3000 });
          this.availableProducts = [];
          this.filteredAvailableProducts = [];
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading available products:', error);
        this.snackBar.open('Error loading available products. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  closeAddModal(): void {
    this.showAddModal = false;
    this.selectedAvailableProducts = new Set();
    this.cdr.detectChanges();
  }

  toggleSelectAllAvailable(): void {
    this.selectAllAvailable = !this.selectAllAvailable;
    const currentPageIds = this.filteredAvailableProducts.map(p => p.product_id);
    
    if (this.selectAllAvailable) {
      currentPageIds.forEach(id => this.selectedAvailableProducts.add(id));
    } else {
      currentPageIds.forEach(id => this.selectedAvailableProducts.delete(id));
    }
    this.cdr.detectChanges();
  }

  toggleSelectAvailable(product: AvailableProduct): void {
    const id = product.product_id;
    if (this.selectedAvailableProducts.has(id)) {
      this.selectedAvailableProducts.delete(id);
    } else {
      this.selectedAvailableProducts.add(id);
    }
    this.cdr.detectChanges();
  }

  isAvailableSelected(product: AvailableProduct): boolean {
    return this.selectedAvailableProducts.has(product.product_id);
  }

  filterAvailableProducts(): void {
    let filtered = [...this.availableProducts];
    
    if (this.addModalSearch) {
      const query = this.addModalSearch.toLowerCase();
      filtered = filtered.filter(p => 
        p.product_name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        (p.brand && p.brand.toLowerCase().includes(query)) ||
        (p.barcode && p.barcode.includes(query))
      );
    }
    
    if (this.addModalBrand !== 'all') {
      filtered = filtered.filter(p => p.brand === this.addModalBrand);
    }
    
    if (this.addModalCategory !== 'all') {
      filtered = filtered.filter(p => p.category_name === this.addModalCategory);
    }
    
    this.filteredAvailableProducts = filtered;
    this.cdr.detectChanges();
  }

  addSelectedProducts(): void {
    if (this.selectedAvailableProducts.size === 0) {
      this.snackBar.open('Please select at least one product', 'Close', { duration: 3000 });
      return;
    }

    this.isAddingProducts = true;
    const productIds = Array.from(this.selectedAvailableProducts);
    const currentUser = this.authService.currentUser();
    
    const payload = {
      warehouse_id: this.warehouseId,
      product_ids: productIds,
      created_by: currentUser?.userid
    };

    this.productService.addProductsToWarehouse(payload).subscribe({
      next: (res: any) => {
        this.isAddingProducts = false;
        if (res.status) {
          this.snackBar.open(`✅ ${res.message || 'Products added successfully!'}`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.closeAddModal();
          this.loadWarehouseProducts();
        } else {
          this.snackBar.open(res.message || 'Failed to add products', 'Close', { duration: 3000 });
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isAddingProducts = false;
        console.error('Error adding products:', error);
        this.snackBar.open('Error adding products. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  // ============================================
  // WAREHOUSE MANAGER: DEACTIVATE PRODUCTS
  // ============================================
  
  openDeactivateModal(): void {
    if (this.selectedProductIds.size === 0) {
      this.snackBar.open('Please select at least one product to deactivate', 'Close', { duration: 3000 });
      return;
    }

    this.productsToDeactivate = this.warehouseProducts.filter(
      p => this.selectedProductIds.has(p.warehouse_product_id) && p.is_active
    );

    if (this.productsToDeactivate.length === 0) {
      this.snackBar.open('Selected products are already inactive', 'Close', { duration: 3000 });
      return;
    }

    this.showDeactivateModal = true;
    this.cdr.detectChanges();
  }

  closeDeactivateModal(): void {
    this.showDeactivateModal = false;
    this.productsToDeactivate = [];
    this.cdr.detectChanges();
  }

  confirmDeactivate(): void {
    if (this.productsToDeactivate.length === 0) return;

    this.isDeactivating = true;
    const ids = this.productsToDeactivate.map(p => p.warehouse_product_id);
    const currentUser = this.authService.currentUser();
    
    const payload = {
      warehouse_product_ids: ids,
      modified_by: currentUser?.userid
    };

    this.productService.deactivateWarehouseProducts(payload).subscribe({
      next: (res: any) => {
        this.isDeactivating = false;
        if (res.status) {
          this.snackBar.open(`✅ ${res.message || 'Products deactivated successfully!'}`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.closeDeactivateModal();
          this.selectedProductIds = new Set();
          this.selectAll = false;
          this.loadWarehouseProducts();
        } else {
          this.snackBar.open(res.message || 'Failed to deactivate products', 'Close', { duration: 3000 });
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isDeactivating = false;
        console.error('Error deactivating products:', error);
        this.snackBar.open('Error deactivating products. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  // ============================================
  // WAREHOUSE MANAGER: SINGLE PRODUCT ACTIONS
  // ============================================
  
  toggleProductStatus(product: WarehouseProduct): void {
    const newStatus = !product.is_active;
    const action = newStatus ? 'activate' : 'deactivate';
    
    const payload = {
      warehouse_product_id: product.warehouse_product_id,
      is_active: newStatus,
      modified_by: this.authService.currentUser()?.userid
    };

    this.productService.toggleWarehouseProductStatus(payload).subscribe({
      next: (res: any) => {
        if (res.status) {
          product.is_active = newStatus;
          this.updateStats();
          this.applyFilters();
          this.snackBar.open(`✅ Product ${action}d successfully!`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || `Failed to ${action} product`, 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        console.error(`Error ${action}ing product:`, error);
        this.snackBar.open(`Error ${action}ing product. Please try again.`, 'Close', { duration: 3000 });
      }
    });
  }

  viewProduct(product: WarehouseProduct): void {
    this.snackBar.open(`Viewing ${product.product_name}`, 'Close', { duration: 2000 });
  }

  // ============================================
  // WAREHOUSE MANAGER: HELPER METHODS
  // ============================================
  
  getStatusClass(product: WarehouseProduct): string {
    if (!product.is_active) return 'status-inactive';
    if (product.stock_quantity <= (product.reorder_level || 0)) return 'status-low-stock';
    return 'status-active';
  }

  getStatusLabel(product: WarehouseProduct): string {
    if (!product.is_active) return 'Inactive';
    if (product.stock_quantity <= (product.reorder_level || 0)) return 'Low Stock';
    return 'Active';
  }

  getStatusColor(product: WarehouseProduct): string {
    if (!product.is_active) return '#ef4444';
    if (product.stock_quantity <= (product.reorder_level || 0)) return '#f59e0b';
    return '#22c55e';
  }

  // ============================================
  // ADMIN: LOAD DROPDOWN DATA
  // ============================================
  
  private loadAllDropdownData(): void {
    this.loadCategories();
    this.loadSuppliers();
    this.loadUnits();
    this.loadGstRates();
  }

  private loadCategories(): void {
    this.categoriesLoading = true;
    this.productService.getCategories().subscribe({
      next: (res: any) => {
        this.categoriesLoading = false;
        if (res.status && res.data) {
          this.categoriesData = res.data;
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load categories', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.categoriesLoading = false;
        console.error('Error loading categories:', error);
        this.snackBar.open('Error loading categories. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  private loadSubCategories(categoryId: number = 0): void {
    this.subCategoriesLoading = true;
    this.productService.getSubCategories(categoryId).subscribe({
      next: (res: any) => {
        this.subCategoriesLoading = false;
        if (res.status && res.data) {
          this.subCategories = res.data;
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load sub-categories', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.subCategoriesLoading = false;
        console.error('Error loading sub-categories:', error);
        this.snackBar.open('Error loading sub-categories. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  private loadSuppliers(): void {
    this.suppliersLoading = true;
    setTimeout(() => {
      this.suppliers = [
        { supplier_id: 1, supplier_name: 'Fresh Farms Pvt Ltd' },
        { supplier_id: 2, supplier_name: 'Tech Distributors' },
        { supplier_id: 3, supplier_name: 'Fashion House' }
      ];
      this.suppliersLoading = false;
      this.cdr.detectChanges();
    }, 300);
  }

  private loadUnits(): void {
    this.unitsLoading = true;
    setTimeout(() => {
      this.units = [
        { unit_id: 1, unit_name: 'Piece' },
        { unit_id: 2, unit_name: 'Kilogram (kg)' },
        { unit_id: 3, unit_name: 'Gram (g)' },
        { unit_id: 4, unit_name: 'Litre (L)' },
        { unit_id: 5, unit_name: 'Millilitre (ml)' },
        { unit_id: 6, unit_name: 'Packet' },
        { unit_id: 7, unit_name: 'Bottle' },
        { unit_id: 8, unit_name: 'Box' },
        { unit_id: 9, unit_name: 'Dozen' },
        { unit_id: 10, unit_name: 'Bundle' },
        { unit_id: 11, unit_name: 'Carton' }
      ];
      this.unitsLoading = false;
      this.cdr.detectChanges();
    }, 300);
  }

  private loadGstRates(): void {
    this.gstRatesLoading = true;
    setTimeout(() => {
      this.gstPercentages = [
        { gst_rate_id: 1, gst_label: '0% (Exempt)' },
        { gst_rate_id: 2, gst_label: '5%' },
        { gst_rate_id: 3, gst_label: '12%' },
        { gst_rate_id: 4, gst_label: '18%' },
        { gst_rate_id: 5, gst_label: '28%' }
      ];
      this.gstRatesLoading = false;
      this.cdr.detectChanges();
    }, 300);
  }

  // ============================================
  // ADMIN: PRODUCT FORM OPERATIONS
  // ============================================

  private getDefaultProduct(): Product {
    return {
      product_name: '',
      product_code: '',
      sku: '',
      barcode: '',
      category_id: null,
      sub_category_id: null,
      brand: '',
      description: '',
      unit: 'piece',
      weight: null,
      weight_unit: 'kg',
      length: null,
      width: null,
      height: null,
      color: '',
      size: '',
      manufacturer: '',
      country_of_origin: '',
      opening_stock: null,
      minimum_stock: null,
      maximum_stock: null,
      reorder_level: null,
      reorder_quantity: null,
      purchase_price: null,
      selling_price: null,
      mrp: null,
      discount_percentage: null,
      discount_amount: null,
      currency: 'INR',
      gst_applicable: true,
      gst_percentage: 18,
      hsn_code: '',
      tax_inclusive: false,
      supplier_id: null,
      supplier_product_code: '',
      lead_time: null,
      available_online: true,
      featured_product: false,
      return_allowed: true,
      cash_on_delivery: true,
      home_delivery_available: true,
      search_keywords: '',
      display_order: null,
      status: 'active',
      barcode_required: false,
      batch_required: false,
      expiry_required: false,
      manufacturing_date_required: false,
      serial_number_required: false,
      remarks: '',
      tags: [],
      product_images: []
    };
  }

  private generateProductCode(): void {
    this.productService.getUniqueProductCode().subscribe({
      next: (res: any) => {
        if (res.status && res.uniquecode) {
          this.product.product_code = res.uniquecode;
        } else {
          const prefix = 'PRD';
          const timestamp = Date.now().toString().slice(-6);
          const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
          this.product.product_code = `${prefix}-${timestamp}-${random}`;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        const prefix = 'PRD';
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        this.product.product_code = `${prefix}-${timestamp}-${random}`;
        this.cdr.detectChanges();
      }
    });
  }

  private generateSKU(): void {
    const prefix = 'SKU';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.product.sku = `${prefix}-${timestamp}-${random}`;
  }

  addProduct(): void {
    if (this.isWarehouseManager) {
      this.snackBar.open('Warehouse Managers cannot create new products', 'Close', { duration: 3000 });
      return;
    }
    
    if (!this.isDropdownDataLoaded) {
      this.isLoading = true;
      this.cdr.detectChanges();
      this.loadAllDropdownData();
      
      const checkDataLoaded = setInterval(() => {
        if (!this.categoriesLoading && !this.subCategoriesLoading && 
            !this.suppliersLoading && !this.unitsLoading && !this.gstRatesLoading) {
          clearInterval(checkDataLoaded);
          this.isDropdownDataLoaded = true;
          this.isLoading = false;
          this.initializeAddProduct();
          this.cdr.detectChanges();
        }
      }, 200);
    } else {
      this.initializeAddProduct();
    }
  }

  private initializeAddProduct(): void {
    this.product = this.getDefaultProduct();
    this.generateProductCode();
    this.generateSKU();
    this.viewMode = 'add';
    this.isEditing = false;
    this.cdr.detectChanges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  editProduct(product: Product): void {
    if (this.isWarehouseManager) {
      this.snackBar.open('Warehouse Managers cannot edit global products', 'Close', { duration: 3000 });
      return;
    }
    
    this.product = { 
      ...product,
      product_images: product.product_images || [],
      tags: product.tags || []
    };
    this.viewMode = 'edit';
    this.isEditing = true;
    this.cdr.detectChanges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteProduct(product: Product): void {
    if (this.isWarehouseManager) {
      this.snackBar.open('Warehouse Managers cannot delete products', 'Close', { duration: 3000 });
      return;
    }
    
    if (confirm(`Are you sure you want to delete product "${product.product_name}"?`)) {
      const payload = {
        "product_id": product.product_id,
        "modified_by": this.authService.currentUser()?.userid,
        "modified_date": new Date().toISOString()
      };
      this.productService.deleteProduct(payload).subscribe({
        next: (res: any) => {
          if (res.status) {
            this.products = this.products.filter(p => p.product_id !== product.product_id);
            this.filterProducts();
            this.snackBar.open(`✅ ${res.message || 'Product deleted successfully!'}`, 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to delete product', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          console.error('Error deleting product:', error);
          this.snackBar.open('Error deleting product. Please try again.', 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        }
      });
    }
  }

  // ============================================
  // ADMIN: FILTER PRODUCTS
  // ============================================

  filterProducts(): void {
    if (this.isWarehouseManager) {
      this.applyFilters();
      return;
    }
    
    this.filteredProducts = this.products.filter(product => {
      const matchesSearch = product.product_name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.sku.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.barcode.includes(this.searchQuery);
      const matchesStatus = this.selectedStatus === 'all' || product.status === this.selectedStatus;
      return matchesSearch && matchesStatus;
    });
    this.totalItems = this.filteredProducts.length;
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
    
    this.updateDisplayedData();
    this.cdr.detectChanges();
  }

  // ============================================
  // ADMIN: SECTION TOGGLES
  // ============================================

  toggleSection(section: string): void {
    this.sectionsExpanded[section as keyof typeof this.sectionsExpanded] = 
      !this.sectionsExpanded[section as keyof typeof this.sectionsExpanded];
  }

  // ============================================
  // ADMIN: FILE UPLOAD
  // ============================================

  onFileChange(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        this.product.product_images.push(files[i]);
      }
      this.snackBar.open(`${files.length} image(s) uploaded successfully`, 'Close', { duration: 2000 });
      this.cdr.detectChanges();
    }
  }

  removeImage(index: number): void {
    this.product.product_images.splice(index, 1);
    this.cdr.detectChanges();
  }

  // ============================================
  // ADMIN: TAGS MANAGEMENT
  // ============================================

  addTag(tag: string): void {
    const trimmedTag = tag.trim();
    if (trimmedTag && !this.product.tags.includes(trimmedTag)) {
      this.product.tags.push(trimmedTag);
      this.cdr.detectChanges();
    }
  }

  removeTag(tag: string): void {
    this.product.tags = this.product.tags.filter(t => t !== tag);
    this.cdr.detectChanges();
  }

  // ============================================
  // ADMIN: FORM VALIDATION
  // ============================================

  validateForm(): boolean {
    if (!this.product.product_name.trim()) {
      this.snackBar.open('Product Name is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.product.category_id) {
      this.snackBar.open('Category is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.product.barcode) {
      this.snackBar.open('Barcode is required', 'Close', { duration: 3000 });
      return false;
    }

    if (this.product.selling_price !== null && this.product.purchase_price !== null && 
        this.product.selling_price < this.product.purchase_price) {
      this.snackBar.open('Selling Price cannot be less than Purchase Price', 'Close', { duration: 3000 });
      return false;
    }

    if (this.product.opening_stock !== null && this.product.opening_stock < 0) {
      this.snackBar.open('Opening Stock cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    return true;
  }

  // ============================================
  // ADMIN: PREPARE DATA FOR API
  // ============================================

  private prepareDataForApi(): any {
    const data: any = {
      product_name: this.product.product_name,
      product_code: this.product.product_code,
      sku: this.product.sku,
      barcode: this.product.barcode,
      category_id: this.product.category_id,
      sub_category_id: this.product.sub_category_id,
      brand: this.product.brand,
      description: this.product.description,
      unit: this.product.unit,
      weight: this.product.weight,
      weight_unit: this.product.weight_unit,
      length: this.product.length,
      width: this.product.width,
      height: this.product.height,
      color: this.product.color,
      size: this.product.size,
      manufacturer: this.product.manufacturer,
      country_of_origin: this.product.country_of_origin,
      opening_stock: this.product.opening_stock,
      minimum_stock: this.product.minimum_stock,
      maximum_stock: this.product.maximum_stock,
      reorder_level: this.product.reorder_level,
      reorder_quantity: this.product.reorder_quantity,
      purchase_price: this.product.purchase_price,
      selling_price: this.product.selling_price,
      mrp: this.product.mrp,
      discount_percentage: this.product.discount_percentage,
      discount_amount: this.product.discount_amount,
      currency: this.product.currency,
      gst_applicable: this.product.gst_applicable,
      gst_percentage: this.product.gst_percentage,
      hsn_code: this.product.hsn_code,
      tax_inclusive: this.product.tax_inclusive,
      supplier_id: this.product.supplier_id,
      supplier_product_code: this.product.supplier_product_code,
      lead_time: this.product.lead_time,
      available_online: this.product.available_online,
      featured_product: this.product.featured_product,
      return_allowed: this.product.return_allowed,
      cash_on_delivery: this.product.cash_on_delivery,
      home_delivery_available: this.product.home_delivery_available,
      search_keywords: this.product.search_keywords,
      display_order: this.product.display_order,
      status: this.product.status,
      barcode_required: this.product.barcode_required,
      batch_required: this.product.batch_required,
      expiry_required: this.product.expiry_required,
      manufacturing_date_required: this.product.manufacturing_date_required,
      serial_number_required: this.product.serial_number_required,
      remarks: this.product.remarks,
      tags: this.product.tags
    };

    data.product_images = this.product.product_images.filter((img): img is string => typeof img === 'string');

    return data;
  }

  // ============================================
  // ADMIN: SAVE OPERATIONS
  // ============================================

  onSave(): void {
    if (this.isWarehouseManager) {
      this.snackBar.open('Warehouse Managers cannot create or edit global products', 'Close', { duration: 3000 });
      return;
    }
    
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();
    
    const formData = this.prepareDataForApi();
    const imageFiles = this.product.product_images.filter((img): img is File => img instanceof File);
    
    if (this.viewMode === 'edit' && this.product.product_id) {
      const payload = {
        product_id: this.product.product_id,
        ...formData
      };
      
      this.productService.updateProduct(payload, imageFiles).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const updatedProduct = res.data;
            const index = this.products.findIndex(p => p.product_id === updatedProduct.product_id);
            if (index !== -1) {
              this.products[index] = updatedProduct;
            }
            this.filterProducts();
            this.viewMode = 'list';
            this.isEditing = false;
            this.snackBar.open(`✅ ${res.message || 'Product updated successfully!'}`, 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.updateDisplayedData();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to update product', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          this.isSaving = false;
          console.error('Error updating product:', error);
          this.snackBar.open('Error updating product. Please try again.', 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        }
      });
    } else {
      this.productService.createProduct(formData, imageFiles).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const newProduct = res.data;
            this.products.push(newProduct);
            this.filterProducts();
            this.viewMode = 'list';
            this.isEditing = false;
            this.snackBar.open(`✅ ${res.message || 'Product added successfully!'}`, 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.updateDisplayedData();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to create product', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          this.isSaving = false;
          console.error('Error creating product:', error);
          this.snackBar.open('Error creating product. Please try again.', 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        }
      });
    }
  }

  onSaveAndAddNew(): void {
    if (this.isWarehouseManager) {
      this.snackBar.open('Warehouse Managers cannot create products', 'Close', { duration: 3000 });
      return;
    }
    
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();
    
    const formData = this.prepareDataForApi();
    
    this.productService.createProduct(formData).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (res.status) {
          const newProduct = res.data;
          this.products.push(newProduct);
          this.filterProducts();
          
          this.snackBar.open(`✅ ${res.message || 'Product added! Ready for next entry.'}`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          
          this.product = this.getDefaultProduct();
          this.generateProductCode();
          this.generateSKU();
          this.viewMode = 'add';
          this.updateDisplayedData();
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to create product', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isSaving = false;
        console.error('Error creating product:', error);
        this.snackBar.open('Error creating product. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  // ============================================
  // ADMIN: UTILITY METHODS
  // ============================================

  resetForm(): void {
    if (confirm('Are you sure you want to reset all fields?')) {
      this.product = this.getDefaultProduct();
      this.generateProductCode();
      this.generateSKU();
      this.snackBar.open('Form has been reset', 'Close', { duration: 2000 });
      this.cdr.detectChanges();
    }
  }

  onCancel(): void {
    if (this.viewMode === 'add' || this.viewMode === 'edit') {
      if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
        this.viewMode = 'list';
        this.isEditing = false;
        this.product = this.getDefaultProduct();
        this.cdr.detectChanges();
      }
    } else {
      this.router.navigate(['/dashboard/products']);
    }
  }

  getImagePreview(image: File | string): string {
    if (image instanceof File) {
      return URL.createObjectURL(image);
    }
    return this.productService.imageUrl(image as string);
  }

  getCategoryName(id: number | null | undefined): string {
    if (!id) return 'None';
    const category = this.categoriesData.find(c => c.category_id === id);
    return category ? category.category_name : 'Unknown';
  }

  getSubCategoryName(id: number | null | undefined): string {
    if (!id) return 'None';
    const subCategory = this.subCategories.find(s => s.category_id === id);
    return subCategory ? subCategory.category_name : 'Unknown';
  }

  getSupplierName(id: number | null | undefined): string {
    if (!id) return 'None';
    const supplier = this.suppliers.find(s => s.supplier_id === id);
    return supplier ? supplier.supplier_name : 'Unknown';
  }

  getUnitLabel(unitValue: string): string {
    const unit = this.units.find(u => u.unit_name.toLowerCase() === unitValue.toLowerCase());
    return unit ? unit.unit_name : unitValue;
  }

  calculateDiscount(): void {
    if (this.product.discount_percentage !== null && this.product.mrp !== null) {
      this.product.discount_amount = (this.product.mrp * this.product.discount_percentage) / 100;
      this.cdr.detectChanges();
    }
  }

  getProductCountDisplay(count: number | undefined): string {
    return count !== undefined && count > 0 ? count.toString() : '0';
  }

  // ============================================
  // ADMIN: LOAD SUB-CATEGORIES BY CATEGORY
  // ============================================

  onCategoryChange(): void {
    if (this.product.category_id) {
      this.subCategoriesLoading = true;
      this.product.sub_category_id = null;
      this.cdr.detectChanges();
      
      this.productService.getSubCategories(this.product.category_id).subscribe({
        next: (res: any) => {
          this.subCategoriesLoading = false;
          if (res.status && res.data) {
            this.subCategories = res.data;
            this.cdr.detectChanges();
          } else {
            this.subCategories = [];
            this.snackBar.open(res.message || 'No sub-categories found', 'Close', { duration: 2000 });
          }
        },
        error: (error) => {
          this.subCategoriesLoading = false;
          this.subCategories = [];
          console.error('Error loading sub-categories:', error);
          this.snackBar.open('Error loading sub-categories. Please try again.', 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        }
      });
    } else {
      this.subCategories = [];
      this.product.sub_category_id = null;
      this.cdr.detectChanges();
    }
  }

  // ============================================
  // REFRESH
  // ============================================
  
  refresh(): void {
    if (this.isWarehouseManager) {
      this.loadWarehouseProducts();
    } else {
      this.loadProducts();
    }
  }

  // ============================================
  // NAVIGATION
  // ============================================
  
  goBack(): void {
    this.router.navigate(['/home']);
  }
}
