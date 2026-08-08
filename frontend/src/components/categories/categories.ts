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
import { GetLoginFromTokenService } from '../../services/auth.service';

// ============================================
// INTERFACES FOR API RESPONSES
// ============================================
interface CategoryType {
  category_type_id: number;
  type_name: string;
}

interface Unit {
  unit_id: number;
  unit_name: string;
}

interface GstRate {
  gst_rate_id: number;
  gst_label: string;
}

interface Tag {
  tag_id: number;
  tag_name: string;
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
    MatProgressSpinner
  ],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class Categories implements OnInit, AfterViewInit {
  // View modes
  viewMode: 'list' | 'add' | 'edit' = 'list';
  
  // Form data - uses database field names
  category: Category = this.getDefaultCategory();
  
  // UI State
  isEditing = false;
  isLoading = false;
  isSaving = false;
  isLoadingDropdowns = false;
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
    'category_name',
    'category_code',
    'parentCategoryName',
    'category_type',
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

  // ============================================
  // DYNAMIC DROPDOWN DATA (FROM API)
  // ============================================
  
  // Category Types (from API)
  categoryTypes: { label: string; value: string }[] = [];
  categoryTypesLoading = false;
  
  // Units (from API)
  units: { label: string; value: string }[] = [];
  unitsLoading = false;
  
  // GST Rates (from API)
  gstPercentages: { label: string; value: number }[] = [];
  gstRatesLoading = false;
  
  // Tags (from API)
  tagSuggestions: string[] = [];
  tagsLoading = false;
  allTags: Tag[] = [];

  // Parent Categories (from loaded categories)
  parentCategories: { label: string; value: number | null }[] = [];

  // Status Options (static)
  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private apiService: CategoryService,
    private cdr: ChangeDetectorRef,
    private authService: GetLoginFromTokenService,
  ) {}

  ngOnInit(): void {
    // Load all data in parallel
    this.loadAllDropdownData();
    this.loadCategories();
  }
  public getCurrentUser(): any {
    return this.authService.currentUser();
  }

  ngAfterViewInit(): void {
    // Setup paginator and sort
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
  // LOAD ALL DROPDOWN DATA FROM APIS
  // ============================================
  
  /**
   * Load all dropdown data in parallel
   */
  private loadAllDropdownData(): void {
    this.isLoadingDropdowns = true;
    
    // Load all dropdown data in parallel
    Promise.all([
      this.loadCategoryTypes(),
      this.loadUnits(),
      this.loadGstRates(),
      this.loadTags()
    ]).finally(() => {
      this.isLoadingDropdowns = false;
      this.cdr.detectChanges();
    });
  }

  /**
   * Load Category Types from API
   */
  private loadCategoryTypes(): Promise<void> {
    return new Promise((resolve) => {
      this.categoryTypesLoading = true;
      this.apiService.getCategoryTypes().subscribe({
        next: (res: any) => {
          this.categoryTypesLoading = false;
          if (res.status && res.data) {
            this.categoryTypes = res.data.map((item: CategoryType) => ({
              label: item.type_name,
              value: item.type_name.toLowerCase().replace(/\s+/g, '_')
            }));
            console.log('✅ Category Types loaded:', this.categoryTypes.length);
          }
          resolve();
        },
        error: (error) => {
          this.categoryTypesLoading = false;
          console.error('Error loading category types:', error);
          // Fallback to static data
          this.categoryTypes = this.getDefaultCategoryTypes();
          resolve();
        }
      });
    });
  }

  /**
   * Load Units from API
   */
  private loadUnits(): Promise<void> {
    return new Promise((resolve) => {
      this.unitsLoading = true;
      this.apiService.getUnits().subscribe({
        next: (res: any) => {
          this.unitsLoading = false;
          if (res.status && res.data) {
            this.units = res.data.map((item: Unit) => ({
              label: item.unit_name,
              value: item.unit_name.toLowerCase()
            }));
            console.log('✅ Units loaded:', this.units.length);
          }
          resolve();
        },
        error: (error) => {
          this.unitsLoading = false;
          console.error('Error loading units:', error);
          // Fallback to static data
          this.units = this.getDefaultUnits();
          resolve();
        }
      });
    });
  }

  /**
   * Load GST Rates from API
   */
  private loadGstRates(): Promise<void> {
    return new Promise((resolve) => {
      this.gstRatesLoading = true;
      this.apiService.getGstRates().subscribe({
        next: (res: any) => {
          this.gstRatesLoading = false;
          if (res.status && res.data) {
            this.gstPercentages = res.data.map((item: GstRate) => ({
              label: item.gst_label,
              value: parseInt(item.gst_label.replace(/[^0-9]/g, '')) || 0
            }));
            console.log('✅ GST Rates loaded:', this.gstPercentages.length);
          }
          resolve();
        },
        error: (error) => {
          this.gstRatesLoading = false;
          console.error('Error loading GST rates:', error);
          // Fallback to static data
          this.gstPercentages = this.getDefaultGstRates();
          resolve();
        }
      });
    });
  }

  /**
   * Load Tags from API
   */
  private loadTags(): Promise<void> {
    return new Promise((resolve) => {
      this.tagsLoading = true;
      this.apiService.getTags().subscribe({
        next: (res: any) => {
          this.tagsLoading = false;
          if (res.status && res.data) {
            this.allTags = res.data;
            this.tagSuggestions = res.data.map((item: Tag) => item.tag_name);
            console.log('✅ Tags loaded:', this.tagSuggestions.length);
          }
          resolve();
        },
        error: (error) => {
          this.tagsLoading = false;
          console.error('Error loading tags:', error);
          // Fallback to static data
          this.tagSuggestions = this.getDefaultTags();
          resolve();
        }
      });
    });
  }

  // ============================================
  // FALLBACK STATIC DATA (if APIs fail)
  // ============================================
  
  private getDefaultCategoryTypes(): { label: string; value: string }[] {
    return [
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
  }

  private getDefaultUnits(): { label: string; value: string }[] {
    return [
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
  }

  private getDefaultGstRates(): { label: string; value: number }[] {
    return [
      { label: '0% (Exempt)', value: 0 },
      { label: '5%', value: 5 },
      { label: '12%', value: 12 },
      { label: '18%', value: 18 },
      { label: '28%', value: 28 }
    ];
  }

  private getDefaultTags(): string[] {
    return [
      'organic', 'fresh', 'premium', 'bulk', 'local',
      'imported', 'seasonal', 'best-seller', 'new-arrival',
      'eco-friendly', 'handmade', 'authentic'
    ];
  }

  // ============================================
  // CATEGORY CRUD OPERATIONS
  // ============================================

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
          // Map API response to Category interface (database field names)
          this.categories = res.data.map((item: any) => ({
            // Database fields (exact match)
            category_id: item.category_id,
            category_name: item.category_name,
            category_code: item.category_code,
            category_type: item.category_type,
            parent_category_id: item.parent_category_id,
            description: item.description,
            image_url: item.image_url,
            display_order: item.display_order,
            is_active: item.is_active,
            default_unit: item.default_unit,
            low_stock_alert: item.low_stock_alert,
            reorder_level: item.reorder_level,
            is_barcode_required: item.is_barcode_required,
            is_batch_required: item.is_batch_required,
            is_expiry_required: item.is_expiry_required,
            is_manufacturing_required: item.is_manufacturing_required,
            is_stock_tracking_enabled: item.is_stock_tracking_enabled,
            is_gst_applicable: item.is_gst_applicable,
            gst_percentage: item.gst_percentage,
            hsn_code: item.hsn_code,
            is_marketplace_visible: item.is_marketplace_visible,
            is_featured: item.is_featured,
            is_discount_allowed: item.is_discount_allowed,
            is_return_allowed: item.is_return_allowed,
            sort_priority: item.sort_priority,
            remarks: item.remarks,
            created_by: item.created_by,
            created_date: item.created_date,
            modified_by: item.modified_by,
            modified_date: item.modified_date,
            
            // UI helper fields
            parentCategoryName: item.parent_category_name || '',
            categoryImage: item.image_url,
            tags: item.tags || [],
            productCount: item.product_count || 0,
            status: item.is_active ? 'active' : 'inactive'
          }));

          console.log('Categories mapped:', this.categories);
          
          // Set filtered categories
          this.filteredCategories = [...this.categories];
          this.totalItems = this.filteredCategories.length;
          
          // Update parent categories
          this.updateParentCategories();
          
          // Update displayed data with pagination
          this.updateDisplayedData();
          
          // Force change detection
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
   * Update displayed data with pagination
   */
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
        .filter(c => c.is_active && c.category_id !== this.category?.category_id)
        .map(c => ({ 
          label: c.category_name, 
          value: c.category_id || null 
        }))
    ];
    this.cdr.detectChanges();
  }

  // ============================================
  // FILTERING
  // ============================================

  /**
   * Filter categories based on search and status
   */
  filterCategories(): void {
    this.filteredCategories = this.categories.filter(category => {
      const matchesSearch = category.category_name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           category.category_code.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                           category.category_type.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesStatus = this.selectedStatus === 'all' || 
                           (this.selectedStatus === 'active' ? category.is_active : !category.is_active);
      return matchesSearch && matchesStatus;
    });
    
    // Reset paginator to first page
    if (this.paginator) {
      this.paginator.firstPage();
    }
    
    // Update displayed data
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

  // ============================================
  // CATEGORY FORM OPERATIONS
  // ============================================

  /**
   * Get default category object with database field names
   */
  private getDefaultCategory(): Category {
    return {
  // Database fields
  category_id: 0,
  category_name: '',
  category_code: '',
  category_type: '',
  parent_category_id: null,
  description: '',
  image_url: null,
  display_order: null,
  is_active: true,
  default_unit: 'pieces',
  low_stock_alert: null,
  reorder_level: null,
  is_barcode_required: false,
  is_batch_required: false,
  is_expiry_required: false,
  is_manufacturing_required: false,
  is_stock_tracking_enabled: true,
  is_gst_applicable: true,
  gst_percentage: 18,
  hsn_code: '',
  is_marketplace_visible: true,
  is_featured: false,
  is_discount_allowed: true,
  is_return_allowed: true,
  sort_priority: null,
  remarks: '',

  // UI helper fields
  parentCategoryName: '',
  categoryImage: null,
  tags: [],
  productCount: 0,
  status: 'active',
  allowDiscount: undefined,
  featuredCategory: undefined,
  stockTracking: undefined,
 
};
  }

  /**
   * Generate unique category code
   */
  private generateCategoryCode(): void {
    const prefix = 'CAT';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.category.category_code = `${prefix}-${timestamp}-${random}`;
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
    this.category = { 
      ...category,
      status: category.is_active ? 'active' : 'inactive',
      categoryImage: category.image_url
    };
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
        `Cannot delete category "${category.category_name}" as it has ${category.productCount} products assigned.`,
        'Close',
        { duration: 5000, panelClass: ['error-snackbar'] }
      );
      return;
    }

    if (confirm(`Are you sure you want to delete category "${category.category_name}"?`)) {
      this.apiService.deleteCategory(category.category_id!).subscribe({
        next: (res: any) => {
          if (res.status) {
            this.categories = this.categories.filter(c => c.category_id !== category.category_id);
            this.filterCategories();
            this.updateParentCategories();
            this.snackBar.open(`✅ Category "${category.category_name}" deleted successfully!`, 'Close', {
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

  // ============================================
  // SECTION TOGGLES
  // ============================================

  /**
   * Toggle section expansion
   */
  toggleSection(section: string): void {
    this.sectionsExpanded[section as keyof typeof this.sectionsExpanded] = 
      !this.sectionsExpanded[section as keyof typeof this.sectionsExpanded];
  }

  // ============================================
  // FILE UPLOAD
  // ============================================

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
    this.category.image_url = null;
  }

  // ============================================
  // TAGS MANAGEMENT
  // ============================================

  /**
   * Add tag
   */
  addTag(tag: string): void {
    const trimmedTag = tag.trim().toLowerCase();
    if (trimmedTag && !this.category.tags!.includes(trimmedTag)) {
      this.category.tags!.push(trimmedTag);
    }
  }

  /**
   * Remove tag
   */
  removeTag(tag: string): void {
    this.category.tags = this.category.tags!.filter(t => t !== tag);
  }

  /**
   * Get filtered tag suggestions (exclude already added tags)
   */
  getFilteredTagSuggestions(searchTerm: string): string[] {
    if (!searchTerm) return [];
    const lowerSearch = searchTerm.toLowerCase();
    return this.tagSuggestions
      .filter(tag => 
        tag.toLowerCase().includes(lowerSearch) && 
        !this.category.tags!.includes(tag)
      )
      .slice(0, 10);
  }

  // ============================================
  // FORM VALIDATION
  // ============================================

  /**
   * Validate form
   */
  validateForm(): boolean {
    if (!this.category.category_name.trim()) {
      this.snackBar.open('Category Name is required', 'Close', { duration: 3000 });
      return false;
    }

    if (!this.category.category_type) {
      this.snackBar.open('Category Type is required', 'Close', { duration: 3000 });
      return false;
    }

    if (this.category.low_stock_alert !== null && this.category.low_stock_alert < 0) {
      this.snackBar.open('Low Stock Alert cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    if (this.category.reorder_level !== null && this.category.reorder_level < 0) {
      this.snackBar.open('Reorder Level cannot be negative', 'Close', { duration: 3000 });
      return false;
    }

    return true;
  }

  /**
   * Prepare data for API (convert UI fields to database fields)
   */
  private prepareDataForApi(): any {
    const data: any = {
      category_name: this.category.category_name,
      category_code: this.category.category_code,
      category_type: this.category.category_type,
      parent_category_id: this.category.parent_category_id,
      description: this.category.description,
      display_order: this.category.display_order,
      is_active: this.category.status === 'active',
      default_unit: this.category.default_unit,
      low_stock_alert: this.category.low_stock_alert,
      reorder_level: this.category.reorder_level,
      is_barcode_required: this.category.is_barcode_required,
      is_batch_required: this.category.is_batch_required,
      is_expiry_required: this.category.is_expiry_required,
      is_manufacturing_required: this.category.is_manufacturing_required,
      is_stock_tracking_enabled: this.category.is_stock_tracking_enabled,
      is_gst_applicable: this.category.is_gst_applicable,
      gst_percentage: this.category.gst_percentage,
      hsn_code: this.category.hsn_code,
      is_marketplace_visible: this.category.is_marketplace_visible,
      is_featured: this.category.is_featured,
      is_discount_allowed: this.category.is_discount_allowed,
      is_return_allowed: this.category.is_return_allowed,
      sort_priority: this.category.sort_priority,
      remarks: this.category.remarks
    };

    // Only include image if it's a File (new upload)
    if (this.category.categoryImage instanceof File) {
      data.image_url = this.category.categoryImage;
    }

    // Include tags if they exist
    if (this.category.tags && this.category.tags.length > 0) {
      data.tags = this.category.tags;
    }

    return data;
  }

  // ============================================
  // SAVE OPERATIONS
  // ============================================

  /**
   * Save category
   */
  onSave(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSaving = true;
    
    const formData = this.prepareDataForApi();
    
    if (this.viewMode === 'edit' && this.category.category_id) {
      this.apiService.updateCategory(this.category.category_id, formData).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const index = this.categories.findIndex(c => c.category_id === this.category.category_id);
            if (index !== -1) {
              this.categories[index] = { 
                ...this.categories[index],
                ...formData,
                is_active: formData.is_active,
                status: formData.is_active ? 'active' : 'inactive'
              };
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
      const payload = {
        ...formData,
        "created_by" : this.getCurrentUser().userid
      }
      this.apiService.createCategory(formData).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            const newCategory = { 
              ...formData,
              category_id: res.data?.category_id || this.categories.length + 1,
              is_active: formData.is_active,
              status: formData.is_active ? 'active' : 'inactive',
              productCount: 0
            };
            this.categories.push(newCategory);
            this.filterCategories();
            this.updateParentCategories();
            this.viewMode = 'list';
            this.isEditing = false;
            this.snackBar.open('✅ Category added successfully!', 'Close', {
              duration: 3000,
              panelClass: ['success-snackbar']
            });
            this.loadCategories()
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
    
    const formData = this.prepareDataForApi();
    
    this.apiService.createCategory(formData).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (res.status) {
          const newCategory = { 
            ...formData,
            category_id: res.data?.category_id || this.categories.length + 1,
            is_active: formData.is_active,
            status: formData.is_active ? 'active' : 'inactive',
            productCount: 0
          };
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

  // ============================================
  // UTILITY METHODS
  // ============================================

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
    if (typeof this.category.categoryImage === 'string') {
      return this.category.categoryImage;
    }
    return null;
  }

  /**
   * Get status badge class
   */
  getStatusClass(isActive: boolean | undefined): string {
    return isActive ? 'status-active' : 'status-inactive';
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
   * Get GST rate display
   */
  getGstDisplay(value: number): string {
    const found = this.gstPercentages.find(g => g.value === value);
    return found ? found.label : `${value}%`;
  }

  /**
   * Get unit display
   */
  getUnitDisplay(value: string): string {
    const found = this.units.find(u => u.value === value);
    return found ? found.label : value;
  }

  /**
   * Get parent category label by ID
   */
  getParentLabel(parentId: number | null): string {
    if (parentId === null) {
      return 'None (Top Level)';
    }
    const parent = this.categories.find(c => c.category_id === parentId);
    return parent ? parent.category_name : 'Unknown';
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