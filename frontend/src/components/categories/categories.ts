// categories.component.ts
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
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// ============================================
// INTERFACES
// ============================================
export interface Category {
  id?: number;
  categoryName: string;
  categoryCode: string;
  parentCategoryId: number | null;
  parentCategoryName?: string;
  categoryType: string;
  description: string;
  categoryImage: File | string | null;
  displayOrder: number | null;
  status: 'active' | 'inactive';
  defaultUnit: string;
  barcodeRequired: boolean;
  batchRequired: boolean;
  expiryRequired: boolean;
  manufacturingDateRequired: boolean;
  stockTracking: boolean;
  lowStockAlert: number | null;
  reorderLevel: number | null;
  gstApplicable: boolean;
  gstPercentage: number | null;
  hsnCode: string;
  marketplaceVisible: boolean;
  featuredCategory: boolean;
  allowDiscount: boolean;
  returnAllowed: boolean;
  remarks: string;
  tags: string[];
  sortPriority: number | null;
  createdBy?: string;
  createdDate?: Date;
  modifiedBy?: string;
  modifiedDate?: Date;
  productCount?: number;
}

@Component({
  selector: 'app-categories',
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
    MatDialogModule,
    MatTooltipModule,

  ],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class Categories implements OnInit {
   // View modes
  viewMode: 'list' | 'add' | 'edit' = 'list';
  
  // Form data
  category: Category = this.getDefaultCategory();
  
  // UI State
  isEditing = false;
  isLoading = false;
  isSaving = false;
  searchQuery = '';
  selectedStatus = 'all';
  
  // Categories list
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  
  // Table columns
  displayedColumns: string[] = [
    'sno',
    'categoryName',
    'categoryCode',
    'parentCategoryName',
    'categoryType',
    'status',
    'productCount',
    'actions'
  ];

  sectionsExpanded = {
    basicInfo: true,
    inventorySettings: true,
    taxInfo: true,
    marketplaceSettings: true,
    additionalInfo: true
  };

  // Dropdown Options
  categoryTypes = [
    { label: 'Grocery', value: 'grocery' },
    { label: 'Electronics', value: 'electronics' },
    { label: 'Fashion', value: 'fashion' },
    { label: 'Stationery', value: 'stationery' },
    { label: 'Pharmacy', value: 'pharmacy' },
    { label: 'Furniture', value: 'furniture' },
    { label: 'Home & Kitchen', value: 'home_kitchen' },
    { label: 'Sports', value: 'sports' },
    { label: 'Automobile', value: 'automobile' },
    { label: 'Others', value: 'others' }
  ];

  parentCategories: { label: string; value: number | null }[] = [];

  units = [
    { label: 'Pieces', value: 'pieces' },
    { label: 'Kilogram (kg)', value: 'kg' },
    { label: 'Gram (g)', value: 'g' },
    { label: 'Liter (L)', value: 'l' },
    { label: 'Milliliter (ml)', value: 'ml' },
    { label: 'Meter (m)', value: 'm' },
    { label: 'Centimeter (cm)', value: 'cm' },
    { label: 'Inch', value: 'inch' },
    { label: 'Box', value: 'box' },
    { label: 'Packet', value: 'packet' },
    { label: 'Carton', value: 'carton' }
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
    'eco-friendly', 'handmade', 'authentic'
  ];

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  /**
   * Load categories (simulated API call)
   */
  private loadCategories(): void {
    this.isLoading = true;
    
    setTimeout(() => {
      this.categories = this.getMockCategories();
      this.filteredCategories = [...this.categories];
      this.updateParentCategories();
      this.isLoading = false;
    }, 500);
  }

  /**
   * Get mock categories data
   */
  private getMockCategories(): Category[] {
    return [
      {
        id: 1,
        categoryName: 'Fresh Vegetables',
        categoryCode: 'CAT-001-123',
        parentCategoryId: null,
        parentCategoryName: 'None (Top Level)',
        categoryType: 'grocery',
        description: 'Fresh seasonal vegetables',
        categoryImage: null,
        displayOrder: 1,
        status: 'active',
        defaultUnit: 'kg',
        barcodeRequired: true,
        batchRequired: false,
        expiryRequired: true,
        manufacturingDateRequired: false,
        stockTracking: true,
        lowStockAlert: 50,
        reorderLevel: 100,
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '0701',
        marketplaceVisible: true,
        featuredCategory: true,
        allowDiscount: true,
        returnAllowed: true,
        remarks: 'Fresh produce section',
        tags: ['organic', 'fresh', 'seasonal'],
        sortPriority: 1,
        productCount: 234
      },
      {
        id: 2,
        categoryName: 'Electronics',
        categoryCode: 'CAT-002-456',
        parentCategoryId: null,
        parentCategoryName: 'None (Top Level)',
        categoryType: 'electronics',
        description: 'Consumer electronics and gadgets',
        categoryImage: null,
        displayOrder: 2,
        status: 'active',
        defaultUnit: 'pieces',
        barcodeRequired: true,
        batchRequired: true,
        expiryRequired: false,
        manufacturingDateRequired: true,
        stockTracking: true,
        lowStockAlert: 10,
        reorderLevel: 25,
        gstApplicable: true,
        gstPercentage: 18,
        hsnCode: '8517',
        marketplaceVisible: true,
        featuredCategory: true,
        allowDiscount: true,
        returnAllowed: true,
        remarks: 'High-value electronics',
        tags: ['premium', 'imported', 'gadgets'],
        sortPriority: 2,
        productCount: 156
      },
      {
        id: 3,
        categoryName: 'Organic Vegetables',
        categoryCode: 'CAT-003-789',
        parentCategoryId: 1,
        parentCategoryName: 'Fresh Vegetables',
        categoryType: 'grocery',
        description: 'Certified organic vegetables',
        categoryImage: null,
        displayOrder: 1,
        status: 'active',
        defaultUnit: 'kg',
        barcodeRequired: true,
        batchRequired: false,
        expiryRequired: true,
        manufacturingDateRequired: false,
        stockTracking: true,
        lowStockAlert: 30,
        reorderLevel: 60,
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '0702',
        marketplaceVisible: true,
        featuredCategory: false,
        allowDiscount: true,
        returnAllowed: true,
        remarks: 'Premium organic section',
        tags: ['organic', 'premium', 'eco-friendly'],
        sortPriority: 1,
        productCount: 89
      },
      {
        id: 4,
        categoryName: 'Fashion',
        categoryCode: 'CAT-004-321',
        parentCategoryId: null,
        parentCategoryName: 'None (Top Level)',
        categoryType: 'fashion',
        description: 'Clothing and accessories',
        categoryImage: null,
        displayOrder: 3,
        status: 'active',
        defaultUnit: 'pieces',
        barcodeRequired: true,
        batchRequired: false,
        expiryRequired: false,
        manufacturingDateRequired: false,
        stockTracking: true,
        lowStockAlert: 20,
        reorderLevel: 50,
        gstApplicable: true,
        gstPercentage: 12,
        hsnCode: '6201',
        marketplaceVisible: true,
        featuredCategory: false,
        allowDiscount: true,
        returnAllowed: true,
        remarks: 'Seasonal fashion items',
        tags: ['fashion', 'trendy', 'new-arrival'],
        sortPriority: 3,
        productCount: 312
      },
      {
        id: 5,
        categoryName: 'Pharmacy',
        categoryCode: 'CAT-005-654',
        parentCategoryId: null,
        parentCategoryName: 'None (Top Level)',
        categoryType: 'pharmacy',
        description: 'Medicines and healthcare products',
        categoryImage: null,
        displayOrder: 4,
        status: 'inactive',
        defaultUnit: 'pieces',
        barcodeRequired: true,
        batchRequired: true,
        expiryRequired: true,
        manufacturingDateRequired: true,
        stockTracking: true,
        lowStockAlert: 15,
        reorderLevel: 30,
        gstApplicable: true,
        gstPercentage: 5,
        hsnCode: '3001',
        marketplaceVisible: false,
        featuredCategory: false,
        allowDiscount: false,
        returnAllowed: false,
        remarks: 'Prescription medicines',
        tags: ['pharmacy', 'healthcare', 'prescription'],
        sortPriority: 4,
        productCount: 0
      }
    ];
  }

  /**
   * Update parent categories dropdown
   */
  private updateParentCategories(): void {
    this.parentCategories = [
      { label: 'None (Top Level)', value: null },
      ...this.categories
        .filter(c => c.status === 'active' && c.id !== this.category?.id)
        .map(c => ({ 
          label: c.categoryName, 
          value: c.id || null 
        }))
    ];
  }

  /**
   * Get parent category label by ID
   */
  getParentLabel(parentId: number | null): string {
    if (parentId === null) {
      return 'None (Top Level)';
    }
    const parent = this.categories.find(c => c.id === parentId);
    return parent ? parent.categoryName : 'Unknown';
  }

  /**
   * Filter categories based on search and status
   */
  filterCategories(): void {
    this.filteredCategories = this.categories.filter(category => {
      const matchesSearch = category.categoryName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           category.categoryCode.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           category.categoryType.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesStatus = this.selectedStatus === 'all' || category.status === this.selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }

  /**
   * Clear search filters
   */
  clearFilters(): void {
    this.searchQuery = '';
    this.selectedStatus = 'all';
    this.filterCategories();
  }

  /**
   * Get default category object
   */
  private getDefaultCategory(): Category {
    return {
      categoryName: '',
      categoryCode: '',
      parentCategoryId: null,
      parentCategoryName: '',
      categoryType: '',
      description: '',
      categoryImage: null,
      displayOrder: null,
      status: 'active',
      defaultUnit: 'pieces',
      barcodeRequired: false,
      batchRequired: false,
      expiryRequired: false,
      manufacturingDateRequired: false,
      stockTracking: true,
      lowStockAlert: null,
      reorderLevel: null,
      gstApplicable: true,
      gstPercentage: 18,
      hsnCode: '',
      marketplaceVisible: true,
      featuredCategory: false,
      allowDiscount: true,
      returnAllowed: true,
      remarks: '',
      tags: [],
      sortPriority: null,
      productCount: 0
    };
  }

  /**
   * Generate unique category code
   */
  private generateCategoryCode(): void {
    const prefix = 'CAT';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.category.categoryCode = `${prefix}-${timestamp}-${random}`;
  }

  /**
   * Navigate to add category
   */
  addCategory(): void {
    this.category = this.getDefaultCategory();
    this.generateCategoryCode();
    this.viewMode = 'add';
    this.isEditing = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Edit category
   */
  editCategory(category: Category): void {
    this.category = { ...category };
    this.viewMode = 'edit';
    this.isEditing = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Delete category
   */
  deleteCategory(category: Category): void {
    if (category.productCount && category.productCount > 0) {
      this.snackBar.open(
        `Cannot delete category "${category.categoryName}" as it has ${category.productCount} products assigned.`,
        'Close',
        { duration: 5000, panelClass: ['error-snackbar'] }
      );
      return;
    }

    if (confirm(`Are you sure you want to delete category "${category.categoryName}"?`)) {
      setTimeout(() => {
        this.categories = this.categories.filter(c => c.id !== category.id);
        this.filterCategories();
        this.updateParentCategories();
        this.snackBar.open(`✅ Category "${category.categoryName}" deleted successfully!`, 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }, 500);
    }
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
    const file = event.target.files[0];
    if (file) {
      this.category.categoryImage = file;
      this.snackBar.open('Image uploaded successfully', 'Close', { duration: 2000 });
    }
  }

  /**
   * Remove uploaded image
   */
  removeImage(): void {
    this.category.categoryImage = null;
  }

  /**
   * Add tag
   */
  addTag(tag: string): void {
    const trimmedTag = tag.trim();
    if (trimmedTag && !this.category.tags.includes(trimmedTag)) {
      this.category.tags.push(trimmedTag);
    }
  }

  /**
   * Remove tag
   */
  removeTag(tag: string): void {
    this.category.tags = this.category.tags.filter(t => t !== tag);
  }

  /**
   * Validate form
   */
  validateForm(): boolean {
    if (!this.category.categoryName.trim()) {
      this.snackBar.open('Category Name is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.category.categoryType) {
      this.snackBar.open('Category Type is required', 'Close', { duration: 3000 });
      return false;
    }

    if (this.category.lowStockAlert !== null && this.category.lowStockAlert < 0) {
      this.snackBar.open('Low Stock Alert cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    if (this.category.reorderLevel !== null && this.category.reorderLevel < 0) {
      this.snackBar.open('Reorder Level cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    return true;
  }

  /**
   * Save category
   */
  onSave(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    setTimeout(() => {
      this.isSaving = false;
      
      if (this.category.parentCategoryId) {
        const parent = this.categories.find(c => c.id === this.category.parentCategoryId);
        this.category.parentCategoryName = parent ? parent.categoryName : '';
      } else {
        this.category.parentCategoryName = 'None (Top Level)';
      }
      
      if (this.viewMode === 'edit' && this.category.id) {
        const index = this.categories.findIndex(c => c.id === this.category.id);
        if (index !== -1) {
          this.categories[index] = { ...this.category };
        }
        this.snackBar.open('✅ Category updated successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      } else {
        const newId = Math.max(...this.categories.map(c => c.id || 0)) + 1;
        this.category.id = newId;
        this.category.productCount = 0;
        this.categories.push({ ...this.category });
        this.snackBar.open('✅ Category added successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }
      
      this.filterCategories();
      this.updateParentCategories();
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
      
      if (this.category.parentCategoryId) {
        const parent = this.categories.find(c => c.id === this.category.parentCategoryId);
        this.category.parentCategoryName = parent ? parent.categoryName : '';
      } else {
        this.category.parentCategoryName = 'None (Top Level)';
      }
      
      const newId = Math.max(...this.categories.map(c => c.id || 0)) + 1;
      this.category.id = newId;
      this.category.productCount = 0;
      this.categories.push({ ...this.category });
      
      this.filterCategories();
      this.updateParentCategories();
      
      this.snackBar.open('✅ Category added! Ready for next entry.', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      
      this.category = this.getDefaultCategory();
      this.generateCategoryCode();
      this.viewMode = 'add';
      this.isSaving = false;
    }, 1500);
  }

  /**
   * Reset form
   */
  resetForm(): void {
    if (confirm('Are you sure you want to reset all fields?')) {
      this.category = this.getDefaultCategory();
      this.generateCategoryCode();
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
        this.category = this.getDefaultCategory();
      }
    } else {
      this.router.navigate(['/dashboard/categories']);
    }
  }

  /**
   * Get image preview URL
   */
  getImagePreview(): string | null {
    if (this.category.categoryImage instanceof File) {
      return URL.createObjectURL(this.category.categoryImage);
    }
    return null;
  }

  /**
   * Get status badge class
   */
  getStatusClass(status: string): string {
    return status === 'active' ? 'status-active' : 'status-inactive';
  }

  /**
   * Get category type display name
   */
  getCategoryTypeDisplay(type: string): string {
    const found = this.categoryTypes.find(t => t.value === type);
    return found ? found.label : type;
  }

  /**
   * Get product count display
   */
  getProductCountDisplay(count: number | undefined): string {
    return count !== undefined && count > 0 ? count.toString() : '0';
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
}
