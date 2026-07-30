// categories.component.ts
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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule, MatProgressSpinner } from '@angular/material/progress-spinner';
import { CategoryService } from '../../services/category/category';
import { Category } from '../../interfaces/category/category';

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
    MatProgressSpinner
],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class Categories implements OnInit, AfterViewInit {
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
  
  // ✅ Pagination
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  // Pagination settings
  pageSize: number = 5;
  pageSizeOptions: number[] = [5, 10, 25, 50, 100];
  currentPage: number = 0;
  totalItems: number = 0;
  displayedData: Category[] = [];
  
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
    private snackBar: MatSnackBar,
    private apiService: CategoryService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  ngAfterViewInit(): void {
    // ✅ Setup paginator and sort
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

  /**
   * Load categories from API
   */
  private loadCategories(): void {
    this.isLoading = true;
    console.log('Loading categories...');

    this.apiService.getCategories().subscribe({
      next: (res: any) => {
        console.log('API Response:', res);
        this.isLoading = false;
        
        if (res.status && res.data) {
          // Map API response to your category structure
          this.categories = res.data.map((item: any) => ({
            id: item.category_id,
            category_id: item.category_id,
            categoryName: item.category_name,
            categoryCode: item.category_code,
            description: item.description,
            parentCategoryId: item.parent_category_id,
            parentCategoryName: item.parent_category_name || '',
            categoryType: item.category_type,
            defaultUnit: item.default_unit,
            status: item.is_active ? 'active' : 'inactive',
            is_active: item.is_active,
            is_gst_applicable: item.is_gst_applicable,
            gst_percentage: item.gst_percentage,
            is_barcode_required: item.is_barcode_required,
            is_batch_required: item.is_batch_required,
            is_expiry_required: item.is_expiry_required,
            is_discount_allowed: item.is_discount_allowed,
            is_return_allowed: item.is_return_allowed,
            is_marketplace_visible: item.is_marketplace_visible,
            is_stock_tracking_enabled: item.is_stock_tracking_enabled,
            is_featured: item.is_featured,
            is_manufacturing_required: item.is_manufacturing_required,
            display_order: item.display_order,
            sort_priority: item.sort_priority,
            low_stock_alert: item.low_stock_alert,
            reorder_level: item.reorder_level,
            image_url: item.image_url,
            hsn_code: item.hsn_code,
            remarks: item.remarks,
            created_by: item.created_by,
            created_date: item.created_date,
            modified_by: item.modified_by,
            modified_date: item.modified_date,
            categoryImage: item.image_url,
            barcodeRequired: item.is_barcode_required,
            batchRequired: item.is_batch_required,
            expiryRequired: item.is_expiry_required,
            manufacturingDateRequired: item.is_manufacturing_required,
            stockTracking: item.is_stock_tracking_enabled,
            gstApplicable: item.is_gst_applicable,
            marketplaceVisible: item.is_marketplace_visible,
            featuredCategory: item.is_featured,
            allowDiscount: item.is_discount_allowed,
            returnAllowed: item.is_return_allowed,
            productCount: 0
          }));

          console.log('Categories mapped:', this.categories);
          
          // Set filtered categories
          this.filteredCategories = [...this.categories];
          this.totalItems = this.filteredCategories.length;
          
          // Update parent categories
          this.updateParentCategories();
          
          // ✅ Update displayed data with pagination
          this.updateDisplayedData();
          
          // ✅ Force change detection
          this.cdr.detectChanges();
          
          console.log('Categories loaded:', this.categories.length);
        } else {
          this.snackBar.open(res.message || 'Failed to load categories', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading categories:', error);
        this.snackBar.open('Error loading categories. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * ✅ Update displayed data with pagination
   */
  // ✅ Change from private to public
public updateDisplayedData(): void {
  if (!this.filteredCategories || this.filteredCategories.length === 0) {
    this.displayedData = [];
    this.totalItems = 0;
    return;
  }

  // Sort data if sort is available
  let sortedData = [...this.filteredCategories];
  if (this.sort) {
    const sortActive = this.sort.active;
    const sortDirection = this.sort.direction;
    
    if (sortActive && sortDirection) {
      sortedData = sortedData.sort((a: any, b: any) => {
        const aValue = a[sortActive];
        const bValue = b[sortActive];
        const comparison = aValue < bValue ? -1 : (aValue > bValue ? 1 : 0);
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }
  }

  // Apply pagination
  const startIndex = this.paginator ? this.paginator.pageIndex * this.paginator.pageSize : 0;
  const pageSize = this.paginator ? this.paginator.pageSize : this.pageSize;
  const endIndex = Math.min(startIndex + pageSize, sortedData.length);
  
  this.displayedData = sortedData.slice(startIndex, endIndex);
  this.totalItems = sortedData.length;
  
  // Update paginator length
  if (this.paginator) {
    this.paginator.length = this.totalItems;
  }
  
  this.cdr.detectChanges();
}

  /**
   * Update parent categories dropdown
   */
  private updateParentCategories(): void {
    this.parentCategories = [
      { label: 'None (Top Level)', value: null },
      ...this.categories
        .filter(c => c.status === 'active' && c.category_id !== this.category?.category_id)
        .map(c => ({ 
          label: c.categoryName, 
          value: c.category_id || null 
        }))
    ];
    this.cdr.detectChanges();
  }

  /**
   * Get parent category label by ID
   */
  getParentLabel(parentId: number | null): string {
    if (parentId === null) {
      return 'None (Top Level)';
    }
    const parent = this.categories.find(c => c.category_id === parentId);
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
    
    // ✅ Reset paginator to first page
    if (this.paginator) {
      this.paginator.firstPage();
    }
    
    // ✅ Update displayed data
    this.updateDisplayedData();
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
   * ✅ Handle page size change
   */
  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    if (this.paginator) {
      this.paginator.pageSize = pageSize;
      this.paginator.firstPage();
    }
    this.updateDisplayedData();
  }

  /**
   * Get default category object
   */
  private getDefaultCategory(): Category {
    return {
      category_id: 0,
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
      this.apiService.deleteCategory(category.category_id).subscribe({
        next: (res: any) => {
          if (res.status) {
            this.categories = this.categories.filter(c => c.category_id !== category.category_id);
            this.filterCategories();
            this.updateParentCategories();
            this.snackBar.open(`✅ Category "${category.categoryName}" deleted successfully!`, 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to delete category', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          console.error('Error deleting category:', error);
          this.snackBar.open('Error deleting category. Please try again.', 'Close', { duration: 3000 });
        }
      });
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
    
    const formData = { ...this.category };
    
    if (this.viewMode === 'edit' && this.category.category_id) {
      this.apiService.updateCategory(this.category.category_id, formData).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const index = this.categories.findIndex(c => c.category_id === this.category.category_id);
            if (index !== -1) {
              this.categories[index] = { ...this.category };
            }
            this.filterCategories();
            this.updateParentCategories();
            this.viewMode = 'list';
            this.isEditing = false;
            this.snackBar.open('✅ Category updated successfully!', 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to update category', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          this.isSaving = false;
          console.error('Error updating category:', error);
          this.snackBar.open('Error updating category. Please try again.', 'Close', { duration: 3000 });
        }
      });
    } else {
      this.apiService.createCategory(formData).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const newCategory = res.data || { ...this.category, id: this.categories.length + 1 };
            this.categories.push(newCategory);
            this.filterCategories();
            this.updateParentCategories();
            this.viewMode = 'list';
            this.isEditing = false;
            this.snackBar.open('✅ Category added successfully!', 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to create category', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          this.isSaving = false;
          console.error('Error creating category:', error);
          this.snackBar.open('Error creating category. Please try again.', 'Close', { duration: 3000 });
        }
      });
    }
  }

  /**
   * Save and add new
   */
  onSaveAndAddNew(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    const formData = { ...this.category };
    
    this.apiService.createCategory(formData).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (res.status) {
          const newCategory = res.data || { ...this.category, id: this.categories.length + 1 };
          this.categories.push(newCategory);
          this.filterCategories();
          this.updateParentCategories();
          
          this.snackBar.open('✅ Category added! Ready for next entry.', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          
          this.category = this.getDefaultCategory();
          this.generateCategoryCode();
          this.viewMode = 'add';
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to create category', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isSaving = false;
        console.error('Error creating category:', error);
        this.snackBar.open('Error creating category. Please try again.', 'Close', { duration: 3000 });
      }
    });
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
        this.cdr.detectChanges();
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