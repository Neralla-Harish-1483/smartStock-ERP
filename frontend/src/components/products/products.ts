// products.component.ts
import { Component, OnInit } from '@angular/core';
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
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
// product.interface.ts
export interface Product {
  // Database fields (exact match)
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
  
  // UI helper fields (not sent to API)
  category_name?: string;
  sub_category_name?: string;
  supplier_name?: string;
  stock?: number;
}
// ============================================
// INTERFACES FOR API RESPONSES
// ============================================
interface Category {
  category_id: number;
  category_name: string;
}

interface SubCategory {
  sub_category_id: number;
  sub_category_name: string;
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
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './products.html',
  styleUrls: ['./products.css']
})
export class Products implements OnInit {
  // View modes
  viewMode: 'list' | 'add' | 'edit' = 'list';
  
  // Form data - uses database field names
  product: Product = this.getDefaultProduct();
  
  // UI State
  isEditing = false;
  isLoading = false;
  isSaving = false;
  searchQuery = '';
  selectedStatus = 'all';
  
  // Products list
  products: Product[] = [];
  filteredProducts: Product[] = [];
  
  // Table columns
  displayedColumns: string[] = [
    'sno',
    'product_name',
    'sku',
    'category_name',
    'selling_price',
    'stock',
    'status',
    'actions'
  ];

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

  // Dropdown Data (from API)
  categories: Category[] = [];
  categoriesLoading = false;
  
  subCategories: SubCategory[] = [];
  subCategoriesLoading = false;
  
  suppliers: Supplier[] = [];
  suppliersLoading = false;
  
  units: Unit[] = [];
  unitsLoading = false;
  
  gstPercentages: GstRate[] = [];
  gstRatesLoading = false;

  // Static Options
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

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadAllDropdownData();
    this.loadProducts();
  }

  // ============================================
  // LOAD DROPDOWN DATA
  // ============================================
  
  private loadAllDropdownData(): void {
    this.loadCategories();
    this.loadSubCategories();
    this.loadSuppliers();
    this.loadUnits();
    this.loadGstRates();
  }

  private loadCategories(): void {
    this.categoriesLoading = true;
    // Simulate API call
    setTimeout(() => {
      this.categories = [
        { category_id: 1, category_name: 'Fresh Vegetables' },
        { category_id: 2, category_name: 'Electronics' },
        { category_id: 3, category_name: 'Fashion' },
        { category_id: 4, category_name: 'Pharmacy' }
      ];
      this.categoriesLoading = false;
    }, 300);
  }

  private loadSubCategories(): void {
    this.subCategoriesLoading = true;
    setTimeout(() => {
      this.subCategories = [
        { sub_category_id: 1, sub_category_name: 'Organic Vegetables', category_id: 1 },
        { sub_category_id: 2, sub_category_name: 'Leafy Vegetables', category_id: 1 },
        { sub_category_id: 3, sub_category_name: 'Root Vegetables', category_id: 1 }
      ];
      this.subCategoriesLoading = false;
    }, 300);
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
    }, 300);
  }

  // ============================================
  // LOAD PRODUCTS
  // ============================================

  private loadProducts(): void {
    this.isLoading = true;
    
    setTimeout(() => {
      this.products = this.getMockProducts();
      this.filteredProducts = [...this.products];
      this.isLoading = false;
    }, 500);
  }

  private getMockProducts(): Product[] {
    return [
      {
        product_id: 1,
        product_name: 'Organic Apples',
        product_code: 'PRD-001-123',
        sku: 'SKU-001-456',
        barcode: '8901234567890',
        category_id: 1,
        category_name: 'Fresh Vegetables',
        sub_category_id: 1,
        sub_category_name: 'Organic Vegetables',
        brand: 'Fresh Farms',
        description: 'Fresh organic apples from Himachal Pradesh',
        unit: 'kg',
        weight: 1,
        weight_unit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Red',
        size: 'medium',
        manufacturer: 'Fresh Farms Pvt Ltd',
        country_of_origin: 'india',
        opening_stock: 100,
        minimum_stock: 20,
        maximum_stock: 500,
        reorder_level: 50,
        reorder_quantity: 100,
        purchase_price: 80,
        selling_price: 120,
        mrp: 150,
        discount_percentage: 10,
        discount_amount: 15,
        currency: 'INR',
        gst_applicable: true,
        gst_percentage: 5,
        hsn_code: '080810',
        tax_inclusive: false,
        supplier_id: 1,
        supplier_name: 'Fresh Farms Pvt Ltd',
        supplier_product_code: 'FF-APPLE-001',
        lead_time: 3,
        available_online: true,
        featured_product: true,
        return_allowed: true,
        cash_on_delivery: true,
        home_delivery_available: true,
        search_keywords: 'apple, organic, fresh fruit',
        display_order: 1,
        status: 'active',
        barcode_required: true,
        batch_required: false,
        expiry_required: true,
        manufacturing_date_required: false,
        serial_number_required: false,
        remarks: 'Premium quality apples',
        tags: ['organic', 'fresh', 'premium'],
        product_images: [],
        stock: 95
      },
      {
        product_id: 2,
        product_name: 'Wireless Headphones Pro',
        product_code: 'PRD-002-456',
        sku: 'SKU-002-789',
        barcode: '8901234567891',
        category_id: 2,
        category_name: 'Electronics',
        sub_category_id: null,
        sub_category_name: '',
        brand: 'SoundTech',
        description: 'Premium wireless headphones with noise cancellation',
        unit: 'piece',
        weight: 0.25,
        weight_unit: 'kg',
        length: 20,
        width: 15,
        height: 5,
        color: 'Black',
        size: 'one_size',
        manufacturer: 'SoundTech Electronics',
        country_of_origin: 'china',
        opening_stock: 50,
        minimum_stock: 10,
        maximum_stock: 200,
        reorder_level: 25,
        reorder_quantity: 50,
        purchase_price: 1500,
        selling_price: 2500,
        mrp: 3000,
        discount_percentage: 15,
        discount_amount: 450,
        currency: 'INR',
        gst_applicable: true,
        gst_percentage: 18,
        hsn_code: '851830',
        tax_inclusive: false,
        supplier_id: 2,
        supplier_name: 'Tech Distributors',
        supplier_product_code: 'TD-WHP-001',
        lead_time: 7,
        available_online: true,
        featured_product: true,
        return_allowed: true,
        cash_on_delivery: true,
        home_delivery_available: true,
        search_keywords: 'headphones, wireless, bluetooth',
        display_order: 2,
        status: 'active',
        barcode_required: true,
        batch_required: true,
        expiry_required: false,
        manufacturing_date_required: true,
        serial_number_required: true,
        remarks: 'Best selling headphones',
        tags: ['premium', 'wireless', 'gadgets'],
        product_images: [],
        stock: 45
      },
      {
        product_id: 3,
        product_name: 'Organic Tomatoes',
        product_code: 'PRD-003-789',
        sku: 'SKU-003-012',
        barcode: '8901234567892',
        category_id: 1,
        category_name: 'Fresh Vegetables',
        sub_category_id: 1,
        sub_category_name: 'Organic Vegetables',
        brand: 'Fresh Farms',
        description: 'Fresh organic tomatoes from local farms',
        unit: 'kg',
        weight: 1,
        weight_unit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Red',
        size: 'medium',
        manufacturer: 'Fresh Farms Pvt Ltd',
        country_of_origin: 'india',
        opening_stock: 200,
        minimum_stock: 30,
        maximum_stock: 800,
        reorder_level: 60,
        reorder_quantity: 150,
        purchase_price: 40,
        selling_price: 60,
        mrp: 80,
        discount_percentage: 5,
        discount_amount: 4,
        currency: 'INR',
        gst_applicable: true,
        gst_percentage: 5,
        hsn_code: '070200',
        tax_inclusive: false,
        supplier_id: 1,
        supplier_name: 'Fresh Farms Pvt Ltd',
        supplier_product_code: 'FF-TOMATO-001',
        lead_time: 2,
        available_online: true,
        featured_product: false,
        return_allowed: true,
        cash_on_delivery: true,
        home_delivery_available: true,
        search_keywords: 'tomato, organic, fresh vegetable',
        display_order: 3,
        status: 'active',
        barcode_required: true,
        batch_required: false,
        expiry_required: true,
        manufacturing_date_required: false,
        serial_number_required: false,
        remarks: 'Seasonal organic tomatoes',
        tags: ['organic', 'fresh', 'seasonal'],
        product_images: [],
        stock: 185
      },
      {
        product_id: 4,
        product_name: 'Medicinal Syrup - Cough',
        product_code: 'PRD-004-321',
        sku: 'SKU-004-345',
        barcode: '8901234567893',
        category_id: 4,
        category_name: 'Pharmacy',
        sub_category_id: null,
        sub_category_name: '',
        brand: 'HealthCare',
        description: 'Effective cough syrup for adults',
        unit: 'bottle',
        weight: 0.1,
        weight_unit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Brown',
        size: 'one_size',
        manufacturer: 'HealthCare Pharma',
        country_of_origin: 'india',
        opening_stock: 30,
        minimum_stock: 10,
        maximum_stock: 100,
        reorder_level: 15,
        reorder_quantity: 30,
        purchase_price: 80,
        selling_price: 120,
        mrp: 150,
        discount_percentage: 0,
        discount_amount: 0,
        currency: 'INR',
        gst_applicable: true,
        gst_percentage: 5,
        hsn_code: '300490',
        tax_inclusive: false,
        supplier_id: 3,
        supplier_name: 'Fashion House',
        supplier_product_code: 'HC-SYRUP-001',
        lead_time: 5,
        available_online: false,
        featured_product: false,
        return_allowed: false,
        cash_on_delivery: false,
        home_delivery_available: true,
        search_keywords: 'cough syrup, medicine, healthcare',
        display_order: 4,
        status: 'inactive',
        barcode_required: true,
        batch_required: true,
        expiry_required: true,
        manufacturing_date_required: true,
        serial_number_required: false,
        remarks: 'Prescription required',
        tags: ['pharmacy', 'healthcare', 'prescription'],
        product_images: [],
        stock: 28
      }
    ];
  }

  // ============================================
  // PRODUCT FORM OPERATIONS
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
    const prefix = 'PRD';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.product.product_code = `${prefix}-${timestamp}-${random}`;
  }

  private generateSKU(): void {
    const prefix = 'SKU';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.product.sku = `${prefix}-${timestamp}-${random}`;
  }

  addProduct(): void {
    this.product = this.getDefaultProduct();
    this.generateProductCode();
    this.generateSKU();
    this.viewMode = 'add';
    this.isEditing = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  editProduct(product: Product): void {
    this.product = { ...product };
    this.viewMode = 'edit';
    this.isEditing = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteProduct(product: Product): void {
    if (confirm(`Are you sure you want to delete product "${product.product_name}"?`)) {
      setTimeout(() => {
        this.products = this.products.filter(p => p.product_id !== product.product_id);
        this.filterProducts();
        this.snackBar.open(`✅ Product "${product.product_name}" deleted successfully!`, 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }, 500);
    }
  }

  // ============================================
  // FILTERING
  // ============================================

  filterProducts(): void {
    this.filteredProducts = this.products.filter(product => {
      const matchesSearch = product.product_name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.sku.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.barcode.includes(this.searchQuery);
      const matchesStatus = this.selectedStatus === 'all' || product.status === this.selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.selectedStatus = 'all';
    this.filterProducts();
  }

  // ============================================
  // SECTION TOGGLES
  // ============================================

  toggleSection(section: string): void {
    this.sectionsExpanded[section as keyof typeof this.sectionsExpanded] = 
      !this.sectionsExpanded[section as keyof typeof this.sectionsExpanded];
  }

  // ============================================
  // FILE UPLOAD
  // ============================================

  onFileChange(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        this.product.product_images.push(files[i]);
      }
      this.snackBar.open(`${files.length} image(s) uploaded successfully`, 'Close', { duration: 2000 });
    }
  }

  removeImage(index: number): void {
    this.product.product_images.splice(index, 1);
  }

  // ============================================
  // TAGS MANAGEMENT
  // ============================================

  addTag(tag: string): void {
    const trimmedTag = tag.trim();
    if (trimmedTag && !this.product.tags.includes(trimmedTag)) {
      this.product.tags.push(trimmedTag);
    }
  }

  removeTag(tag: string): void {
    this.product.tags = this.product.tags.filter(t => t !== tag);
  }

  // ============================================
  // FORM VALIDATION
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
  // PREPARE DATA FOR API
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

    // Handle product_images (if any new files)
    const newImages = this.product.product_images.filter(img => img instanceof File);
    if (newImages.length > 0) {
      data.product_images = newImages;
    }

    return data;
  }

  // ============================================
  // SAVE OPERATIONS
  // ============================================

  onSave(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    const formData = this.prepareDataForApi();
    
    setTimeout(() => {
      this.isSaving = false;
      
      if (this.viewMode === 'edit' && this.product.product_id) {
        const index = this.products.findIndex(p => p.product_id === this.product.product_id);
        if (index !== -1) {
          this.products[index] = { ...this.product, ...formData };
        }
        this.snackBar.open('✅ Product updated successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      } else {
        const newId = Math.max(...this.products.map(p => p.product_id || 0)) + 1;
        const newProduct = { 
          ...formData, 
          product_id: newId,
          category_name: this.getCategoryName(this.product.category_id),
          sub_category_name: this.getSubCategoryName(this.product.sub_category_id),
          supplier_name: this.getSupplierName(this.product.supplier_id),
          stock: this.product.opening_stock || 0
        };
        this.products.push(newProduct);
        this.snackBar.open('✅ Product added successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }
      
      this.filterProducts();
      this.viewMode = 'list';
      this.isEditing = false;
    }, 1500);
  }

  onSaveAndAddNew(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    const formData = this.prepareDataForApi();
    
    setTimeout(() => {
      this.isSaving = false;
      
      const newId = Math.max(...this.products.map(p => p.product_id || 0)) + 1;
      const newProduct = { 
        ...formData, 
        product_id: newId,
        category_name: this.getCategoryName(this.product.category_id),
        sub_category_name: this.getSubCategoryName(this.product.sub_category_id),
        supplier_name: this.getSupplierName(this.product.supplier_id),
        stock: this.product.opening_stock || 0
      };
      this.products.push(newProduct);
      
      this.filterProducts();
      
      this.snackBar.open('✅ Product added! Ready for next entry.', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      
      this.product = this.getDefaultProduct();
      this.generateProductCode();
      this.generateSKU();
      this.viewMode = 'add';
    }, 1500);
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  resetForm(): void {
    if (confirm('Are you sure you want to reset all fields?')) {
      this.product = this.getDefaultProduct();
      this.generateProductCode();
      this.generateSKU();
      this.snackBar.open('Form has been reset', 'Close', { duration: 2000 });
    }
  }

  onCancel(): void {
    if (this.viewMode === 'add' || this.viewMode === 'edit') {
      if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
        this.viewMode = 'list';
        this.isEditing = false;
        this.product = this.getDefaultProduct();
      }
    } else {
      this.router.navigate(['/dashboard/products']);
    }
  }

  getImagePreview(image: File | string): string {
    if (image instanceof File) {
      return URL.createObjectURL(image);
    }
    return image as string;
  }

  getStatusClass(status: string): string {
    return status === 'active' ? 'status-active' : 'status-inactive';
  }

  getCategoryName(id: number | null): string {
    if (!id) return 'None';
    const category = this.categories.find(c => c.category_id === id);
    return category ? category.category_name : 'Unknown';
  }

  getSubCategoryName(id: number | null): string {
    if (!id) return 'None';
    const subCategory = this.subCategories.find(s => s.sub_category_id === id);
    return subCategory ? subCategory.sub_category_name : 'Unknown';
  }

  getSupplierName(id: number | null): string {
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
    }
  }

  getProductCountDisplay(count: number | undefined): string {
    return count !== undefined && count > 0 ? count.toString() : '0';
  }
}