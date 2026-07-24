// products.component.ts - Updated with missing properties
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

export interface Product {
  id?: number;
  productName: string;
  productCode: string;
  sku: string;
  barcode: string;
  categoryId: number | null;
  categoryName?: string;
  subCategoryId: number | null;
  subCategoryName?: string;
  brand: string;
  description: string;
  unit: string;
  weight: number | null;
  weightUnit: string;
  length: number | null;
  width: number | null;
  height: number | null;
  color: string;
  size: string;
  manufacturer: string;
  countryOfOrigin: string;
  openingStock: number | null;
  minimumStock: number | null;
  maximumStock: number | null;
  reorderLevel: number | null;
  reorderQuantity: number | null;
  purchasePrice: number | null;
  sellingPrice: number | null;
  mrp: number | null;
  discountPercentage: number | null;
  discountAmount: number | null;
  currency: string;
  gstApplicable: boolean;
  gstPercentage: number | null;
  hsnCode: string;
  taxInclusive: boolean;
  supplierId: number | null;
  supplierName?: string;
  supplierProductCode: string;
  leadTime: number | null;
  availableOnline: boolean;
  featuredProduct: boolean;
  returnAllowed: boolean;
  cashOnDelivery: boolean;
  homeDeliveryAvailable: boolean;
  remarks: string;
  tags: string[];
  searchKeywords: string;
  displayOrder: number | null;
  productImages: (File | string)[];
  status: 'active' | 'inactive';
  stock?: number;
  // Inventory Settings - Checkbox properties
  barcodeRequired: boolean;
  batchRequired: boolean;
  expiryRequired: boolean;
  manufacturingDateRequired: boolean;
  serialNumberRequired: boolean;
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
  
  // Form data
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
    'productName',
    'sku',
    'categoryName',
    'sellingPrice',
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

  // Dropdown Options
  categories = [
    { label: 'Fresh Vegetables', value: 1 },
    { label: 'Electronics', value: 2 },
    { label: 'Fashion', value: 3 },
    { label: 'Pharmacy', value: 4 }
  ];

  subCategories = [
    { label: 'Organic Vegetables', value: 1 },
    { label: 'Leafy Vegetables', value: 2 },
    { label: 'Root Vegetables', value: 3 }
  ];

  suppliers = [
    { label: 'Fresh Farms Pvt Ltd', value: 1 },
    { label: 'Tech Distributors', value: 2 },
    { label: 'Fashion House', value: 3 }
  ];

  units = [
    { label: 'Piece', value: 'piece' },
    { label: 'Kilogram (kg)', value: 'kg' },
    { label: 'Gram (g)', value: 'g' },
    { label: 'Litre (L)', value: 'l' },
    { label: 'Millilitre (ml)', value: 'ml' },
    { label: 'Packet', value: 'packet' },
    { label: 'Bottle', value: 'bottle' },
    { label: 'Box', value: 'box' },
    { label: 'Dozen', value: 'dozen' },
    { label: 'Bundle', value: 'bundle' },
    { label: 'Carton', value: 'carton' }
  ];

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

  gstPercentages = [
    { label: '0% (Exempt)', value: 0 },
    { label: '5%', value: 5 },
    { label: '12%', value: 12 },
    { label: '18%', value: 18 },
    { label: '28%', value: 28 }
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
    this.loadProducts();
  }

  /**
   * Load products (simulated API call)
   */
  private loadProducts(): void {
    this.isLoading = true;
    
    setTimeout(() => {
      this.products = this.getMockProducts();
      this.filteredProducts = [...this.products];
      this.isLoading = false;
    }, 500);
  }

  /**
   * Get mock products data
   */
  private getMockProducts(): Product[] {
    return [
      {
        id: 1,
        productName: 'Organic Apples',
        productCode: 'PRD-001-123',
        sku: 'SKU-001-456',
        barcode: '8901234567890',
        categoryId: 1,
        categoryName: 'Fresh Vegetables',
        subCategoryId: 1,
        subCategoryName: 'Organic Vegetables',
        brand: 'Fresh Farms',
        description: 'Fresh organic apples from Himachal Pradesh',
        unit: 'kg',
        weight: 1,
        weightUnit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Red',
        size: 'medium',
        manufacturer: 'Fresh Farms Pvt Ltd',
        countryOfOrigin: 'india',
        openingStock: 100,
        minimumStock: 20,
        maximumStock: 500,
        reorderLevel: 50,
        reorderQuantity: 100,
        purchasePrice: 80,
        sellingPrice: 120,
        mrp: 150,
        discountPercentage: 10,
        discountAmount: 15,
        currency: 'INR',
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '080810',
        taxInclusive: false,
        supplierId: 1,
        supplierName: 'Fresh Farms Pvt Ltd',
        supplierProductCode: 'FF-APPLE-001',
        leadTime: 3,
        availableOnline: true,
        featuredProduct: true,
        returnAllowed: true,
        cashOnDelivery: true,
        homeDeliveryAvailable: true,
        remarks: 'Premium quality apples',
        tags: ['organic', 'fresh', 'premium'],
        searchKeywords: 'apple, organic, fresh fruit',
        displayOrder: 1,
        productImages: [],
        status: 'active',
        stock: 95,
        barcodeRequired: true,
        batchRequired: false,
        expiryRequired: true,
        manufacturingDateRequired: false,
        serialNumberRequired: false
      },
      {
        id: 2,
        productName: 'Wireless Headphones Pro',
        productCode: 'PRD-002-456',
        sku: 'SKU-002-789',
        barcode: '8901234567891',
        categoryId: 2,
        categoryName: 'Electronics',
        subCategoryId: null,
        subCategoryName: '',
        brand: 'SoundTech',
        description: 'Premium wireless headphones with noise cancellation',
        unit: 'piece',
        weight: 0.25,
        weightUnit: 'kg',
        length: 20,
        width: 15,
        height: 5,
        color: 'Black',
        size: 'one_size',
        manufacturer: 'SoundTech Electronics',
        countryOfOrigin: 'china',
        openingStock: 50,
        minimumStock: 10,
        maximumStock: 200,
        reorderLevel: 25,
        reorderQuantity: 50,
        purchasePrice: 1500,
        sellingPrice: 2500,
        mrp: 3000,
        discountPercentage: 15,
        discountAmount: 450,
        currency: 'INR',
        gstApplicable: true,
        gstPercentage: 18,
        hsnCode: '851830',
        taxInclusive: false,
        supplierId: 2,
        supplierName: 'Tech Distributors',
        supplierProductCode: 'TD-WHP-001',
        leadTime: 7,
        availableOnline: true,
        featuredProduct: true,
        returnAllowed: true,
        cashOnDelivery: true,
        homeDeliveryAvailable: true,
        remarks: 'Best selling headphones',
        tags: ['premium', 'wireless', 'gadgets'],
        searchKeywords: 'headphones, wireless, bluetooth',
        displayOrder: 2,
        productImages: [],
        status: 'active',
        stock: 45,
        barcodeRequired: true,
        batchRequired: true,
        expiryRequired: false,
        manufacturingDateRequired: true,
        serialNumberRequired: true
      },
      {
        id: 3,
        productName: 'Organic Tomatoes',
        productCode: 'PRD-003-789',
        sku: 'SKU-003-012',
        barcode: '8901234567892',
        categoryId: 1,
        categoryName: 'Fresh Vegetables',
        subCategoryId: 1,
        subCategoryName: 'Organic Vegetables',
        brand: 'Fresh Farms',
        description: 'Fresh organic tomatoes from local farms',
        unit: 'kg',
        weight: 1,
        weightUnit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Red',
        size: 'medium',
        manufacturer: 'Fresh Farms Pvt Ltd',
        countryOfOrigin: 'india',
        openingStock: 200,
        minimumStock: 30,
        maximumStock: 800,
        reorderLevel: 60,
        reorderQuantity: 150,
        purchasePrice: 40,
        sellingPrice: 60,
        mrp: 80,
        discountPercentage: 5,
        discountAmount: 4,
        currency: 'INR',
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '070200',
        taxInclusive: false,
        supplierId: 1,
        supplierName: 'Fresh Farms Pvt Ltd',
        supplierProductCode: 'FF-TOMATO-001',
        leadTime: 2,
        availableOnline: true,
        featuredProduct: false,
        returnAllowed: true,
        cashOnDelivery: true,
        homeDeliveryAvailable: true,
        remarks: 'Seasonal organic tomatoes',
        tags: ['organic', 'fresh', 'seasonal'],
        searchKeywords: 'tomato, organic, fresh vegetable',
        displayOrder: 3,
        productImages: [],
        status: 'active',
        stock: 185,
        barcodeRequired: true,
        batchRequired: false,
        expiryRequired: true,
        manufacturingDateRequired: false,
        serialNumberRequired: false
      },
      {
        id: 4,
        productName: 'Medicinal Syrup - Cough',
        productCode: 'PRD-004-321',
        sku: 'SKU-004-345',
        barcode: '8901234567893',
        categoryId: 4,
        categoryName: 'Pharmacy',
        subCategoryId: null,
        subCategoryName: '',
        brand: 'HealthCare',
        description: 'Effective cough syrup for adults',
        unit: 'bottle',
        weight: 0.1,
        weightUnit: 'kg',
        length: null,
        width: null,
        height: null,
        color: 'Brown',
        size: 'one_size',
        manufacturer: 'HealthCare Pharma',
        countryOfOrigin: 'india',
        openingStock: 30,
        minimumStock: 10,
        maximumStock: 100,
        reorderLevel: 15,
        reorderQuantity: 30,
        purchasePrice: 80,
        sellingPrice: 120,
        mrp: 150,
        discountPercentage: 0,
        discountAmount: 0,
        currency: 'INR',
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '300490',
        taxInclusive: false,
        supplierId: 3,
        supplierName: 'Fashion House',
        supplierProductCode: 'HC-SYRUP-001',
        leadTime: 5,
        availableOnline: false,
        featuredProduct: false,
        returnAllowed: false,
        cashOnDelivery: false,
        homeDeliveryAvailable: true,
        remarks: 'Prescription required',
        tags: ['pharmacy', 'healthcare', 'prescription'],
        searchKeywords: 'cough syrup, medicine, healthcare',
        displayOrder: 4,
        productImages: [],
        status: 'inactive',
        stock: 28,
        barcodeRequired: true,
        batchRequired: true,
        expiryRequired: true,
        manufacturingDateRequired: true,
        serialNumberRequired: false
      }
    ];
  }

  /**
   * Get default product object
   */
  private getDefaultProduct(): Product {
    return {
      productName: '',
      productCode: '',
      sku: '',
      barcode: '',
      categoryId: null,
      categoryName: '',
      subCategoryId: null,
      subCategoryName: '',
      brand: '',
      description: '',
      unit: 'piece',
      weight: null,
      weightUnit: 'kg',
      length: null,
      width: null,
      height: null,
      color: '',
      size: '',
      manufacturer: '',
      countryOfOrigin: '',
      openingStock: null,
      minimumStock: null,
      maximumStock: null,
      reorderLevel: null,
      reorderQuantity: null,
      purchasePrice: null,
      sellingPrice: null,
      mrp: null,
      discountPercentage: null,
      discountAmount: null,
      currency: 'INR',
      gstApplicable: true,
      gstPercentage: 18,
      hsnCode: '',
      taxInclusive: false,
      supplierId: null,
      supplierName: '',
      supplierProductCode: '',
      leadTime: null,
      availableOnline: true,
      featuredProduct: false,
      returnAllowed: true,
      cashOnDelivery: true,
      homeDeliveryAvailable: true,
      remarks: '',
      tags: [],
      searchKeywords: '',
      displayOrder: null,
      productImages: [],
      status: 'active',
      barcodeRequired: false,
      batchRequired: false,
      expiryRequired: false,
      manufacturingDateRequired: false,
      serialNumberRequired: false
    };
  }

  /**
   * Generate unique product code
   */
  private generateProductCode(): void {
    const prefix = 'PRD';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.product.productCode = `${prefix}-${timestamp}-${random}`;
  }

  /**
   * Generate SKU
   */
  private generateSKU(): void {
    const prefix = 'SKU';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.product.sku = `${prefix}-${timestamp}-${random}`;
  }

  /**
   * Navigate to add product
   */
  addProduct(): void {
    this.product = this.getDefaultProduct();
    this.generateProductCode();
    this.generateSKU();
    this.viewMode = 'add';
    this.isEditing = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Edit product
   */
  editProduct(product: Product): void {
    this.product = { ...product };
    this.viewMode = 'edit';
    this.isEditing = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Delete product
   */
  deleteProduct(product: Product): void {
    if (confirm(`Are you sure you want to delete product "${product.productName}"?`)) {
      setTimeout(() => {
        this.products = this.products.filter(p => p.id !== product.id);
        this.filterProducts();
        this.snackBar.open(`✅ Product "${product.productName}" deleted successfully!`, 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }, 500);
    }
  }

  /**
   * Filter products based on search and status
   */
  filterProducts(): void {
    this.filteredProducts = this.products.filter(product => {
      const matchesSearch = product.productName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.sku.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           product.barcode.includes(this.searchQuery);
      const matchesStatus = this.selectedStatus === 'all' || product.status === this.selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }

  /**
   * Clear search filters
   */
  clearFilters(): void {
    this.searchQuery = '';
    this.selectedStatus = 'all';
    this.filterProducts();
  }

  /**
   * Toggle section expansion
   */
  toggleSection(section: string): void {
    this.sectionsExpanded[section as keyof typeof this.sectionsExpanded] = 
      !this.sectionsExpanded[section as keyof typeof this.sectionsExpanded];
  }

  /**
   * Handle file upload
   */
  onFileChange(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        this.product.productImages.push(files[i]);
      }
      this.snackBar.open(`${files.length} image(s) uploaded successfully`, 'Close', { duration: 2000 });
    }
  }

  /**
   * Remove uploaded image
   */
  removeImage(index: number): void {
    this.product.productImages.splice(index, 1);
  }

  /**
   * Add tag
   */
  addTag(tag: string): void {
    const trimmedTag = tag.trim();
    if (trimmedTag && !this.product.tags.includes(trimmedTag)) {
      this.product.tags.push(trimmedTag);
    }
  }

  /**
   * Remove tag
   */
  removeTag(tag: string): void {
    this.product.tags = this.product.tags.filter(t => t !== tag);
  }

  /**
   * Validate form
   */
  validateForm(): boolean {
    if (!this.product.productName.trim()) {
      this.snackBar.open('Product Name is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.product.categoryId) {
      this.snackBar.open('Category is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.product.barcode) {
      this.snackBar.open('Barcode is required', 'Close', { duration: 3000 });
      return false;
    }

    if (this.product.sellingPrice !== null && this.product.purchasePrice !== null && 
        this.product.sellingPrice < this.product.purchasePrice) {
      this.snackBar.open('Selling Price cannot be less than Purchase Price', 'Close', { duration: 3000 });
      return false;
    }

    if (this.product.openingStock !== null && this.product.openingStock < 0) {
      this.snackBar.open('Opening Stock cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    if (this.product.minimumStock !== null && this.product.minimumStock < 0) {
      this.snackBar.open('Minimum Stock cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    return true;
  }

  /**
   * Save product
   */
  onSave(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    setTimeout(() => {
      this.isSaving = false;
      
      if (this.viewMode === 'edit' && this.product.id) {
        const index = this.products.findIndex(p => p.id === this.product.id);
        if (index !== -1) {
          this.products[index] = { ...this.product };
        }
        this.snackBar.open('✅ Product updated successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      } else {
        const newId = Math.max(...this.products.map(p => p.id || 0)) + 1;
        this.product.id = newId;
        this.products.push({ ...this.product });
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

  /**
   * Save and add new
   */
  onSaveAndAddNew(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    setTimeout(() => {
      this.isSaving = false;
      
      const newId = Math.max(...this.products.map(p => p.id || 0)) + 1;
      this.product.id = newId;
      this.products.push({ ...this.product });
      
      this.filterProducts();
      
      this.snackBar.open('✅ Product added! Ready for next entry.', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      
      this.product = this.getDefaultProduct();
      this.generateProductCode();
      this.generateSKU();
      this.viewMode = 'add';
      this.isSaving = false;
    }, 1500);
  }

  /**
   * Reset form
   */
  resetForm(): void {
    if (confirm('Are you sure you want to reset all fields?')) {
      this.product = this.getDefaultProduct();
      this.generateProductCode();
      this.generateSKU();
      this.snackBar.open('Form has been reset', 'Close', { duration: 2000 });
    }
  }

  /**
   * Cancel and go back to list
   */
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

  /**
   * Get image preview URL
   */
  getImagePreview(image: File | string): string {
    if (image instanceof File) {
      return URL.createObjectURL(image);
    }
    return image as string;
  }

  /**
   * Get status badge class
   */
  getStatusClass(status: string): string {
    return status === 'active' ? 'status-active' : 'status-inactive';
  }

  /**
   * Get category name by ID
   */
  getCategoryName(id: number | null): string {
    if (!id) return 'None';
    const category = this.categories.find(c => c.value === id);
    return category ? category.label : 'Unknown';
  }

  /**
   * Get supplier name by ID
   */
  getSupplierName(id: number | null): string {
    if (!id) return 'None';
    const supplier = this.suppliers.find(s => s.value === id);
    return supplier ? supplier.label : 'Unknown';
  }

  /**
   * Check if field has error
   */
  hasError(field: string): boolean {
    return false;
  }

  /**
   * Get field error
   */
  getFieldError(field: string): string {
    return '';
  }

  /**
   * Calculate discount amount from percentage
   */
  calculateDiscount(): void {
    if (this.product.discountPercentage !== null && this.product.mrp !== null) {
      this.product.discountAmount = (this.product.mrp * this.product.discountPercentage) / 100;
    }
  }

  /**
   * Get product count display
   */
  getProductCountDisplay(count: number | undefined): string {
    return count !== undefined && count > 0 ? count.toString() : '0';
  }
}