// categories.component.ts
import { Component, OnInit, signal, WritableSignal } from '@angular/core';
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

// ============================================
// INTERFACES
// ============================================
export interface Category {
  id?: number;
  categoryName: string;
  categoryCode: string;
  parentCategoryId: number | null;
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
    MatChipsModule
  ],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class Categories implements OnInit {
  // Form data
  category: Category = this.getDefaultCategory();
  
  // UI State
  isEditing = false;
  isLoading = false;
  isSaving = false;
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

  parentCategories = [
    { label: 'None (Top Level)', value: null },
    { label: 'Grocery', value: 1 },
    { label: 'Electronics', value: 2 },
    { label: 'Fashion', value: 3 },
    { label: 'Stationery', value: 4 }
  ];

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
    // Auto-generate category code
    this.generateCategoryCode();
  }

  /**
   * Get default category object
   */
  private getDefaultCategory(): Category {
    return {
      categoryName: '',
      categoryCode: '',
      parentCategoryId: null,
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
      sortPriority: null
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
   * Get parent category label by ID
   */
  getParentLabel(parentId: number | null): string {
    if (parentId === null) {
      return 'None (Top Level)';
    }
    const parent = this.parentCategories.find(p => p.value === parentId);
    return parent ? parent.label : 'Unknown';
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
    
    // Simulate API call
    setTimeout(() => {
      this.isSaving = false;
      console.log('Category Saved:', this.category);
      
      this.snackBar.open('✅ Category saved successfully!', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      
      // Reset form after save
      this.resetForm();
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
    
    // Simulate API call
    setTimeout(() => {
      this.isSaving = false;
      console.log('Category Saved:', this.category);
      
      this.snackBar.open('✅ Category saved! Ready for next entry.', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      
      // Reset form but keep for new entry
      this.resetForm();
      this.generateCategoryCode();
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
   * Cancel and go back
   */
  onCancel(): void {
    if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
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
   * Get field error message (simplified)
   */
  getFieldError(field: string): string {
    // This would be more comprehensive in a real app
    return '';
  }

  /**
   * Check if field has error
   */
  hasError(field: string): boolean {
    return false;
  }
}
