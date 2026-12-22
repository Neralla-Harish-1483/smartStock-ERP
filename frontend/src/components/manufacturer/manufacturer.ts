import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { ManufacturerServices } from '../../services/manufacturer/manufacturer';
import { MatSnackBar } from '@angular/material/snack-bar';
import { WarehouseService } from '../../services/warehouses/warehouses';
import { CategoryService } from '../../services/category/category';

// import interfaces
import { IBrand, IManufacturerResponse, IManufacturer,IManufacturerTypes,IStates,ICountries,ITaxRegistrationTypes,
  IndustryTypes,ICapacityUnits,ICategories,ISubcategories} from '../../interfaces/manufacturer/manufacturer';

@Component({
  selector: 'app-manufacturer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './manufacturer.html',
  styleUrl: './manufacturer.css',
})
export class Manufacturer implements OnInit {
  // View states
  viewMode: 'list' | 'create' | 'edit' | 'view' = 'list';
  selectedManufacturer: IManufacturer | null = null;
  activeTab: number = 1;
  
  // Form
  manufacturerForm!: FormGroup;
  
  // Data
  manufacturers: IManufacturer[] = [];
  isLoading: boolean = false;
  searchTerm: string = '';
  errorMessage: string = '';
  
  // Dropdown options - will be populated from API
  manufacturerTypes: IManufacturerTypes[] = [];
  industryTypes: IndustryTypes[] = [];
  capacityUnits: ICapacityUnits[] = [];
  countries: ICountries[] = [];
  states: IStates[] = [];
  taxRegistrationTypes: ITaxRegistrationTypes[] = [];
  brandCategories: ICategories[] = [];
  brandSubCategories: ISubcategories[] = [];
  
  // Filtered sub-categories based on selected category
  filteredSubCategories: ISubcategories[] = [];
  
  // Loading states for dropdowns
  isLoadingDropdowns: boolean = false;
  isLoadingStates = false;
  hasLoadedStates = false;
  isLoadingSubCategories: boolean = false;
  
  // Brand management
  showAddBrandForm: boolean = false;
  selectedCategoryId: number | null = null;
  
  // Document upload status
  documentUploads: { [key: string]: boolean } = {
    gstCertificate: false,
    panCertificate: false,
    manufacturingLicense: false,
    qualityCertificate: false
  };

  documentTypes = ['gstCertificate', 'panCertificate', 'manufacturingLicense', 'qualityCertificate'];

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
    private warehouseService: WarehouseService,
    private authService: GetLoginFromTokenService,
    private manufacturerService: ManufacturerServices,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    console.log('🔄 Manufacturer Component Initialized');
    this.initializeForm();
    this.loadDropdowns();
    this.loadManufacturers();
  }

  // ==================== HELPER METHODS TO FIND IDS BY NAME ====================

  getManufacturerTypeIdByName(name: string): number {
    if (!name) return 0;
    const type = this.manufacturerTypes.find(t => t.manufacturer_type_name === name);
    return type ? type.manufacturer_type_id : 0;
  }

  getStateIdByName(name: string): number {
    if (!name) return 0;
    const state = this.states.find(s => s.state_name === name);
    return state ? state.state_id : 0;
  }

  getCountryIdByName(name: string): number {
    if (!name) return 0;
    const country = this.countries.find(c => c.country_name === name);
    return country ? country.country_id : 0;
  }

  getTaxRegistrationTypeIdByName(name: string): number {
    if (!name) return 0;
    const type = this.taxRegistrationTypes.find(t => t.tax_registration_name === name);
    return type ? type.tax_registration_type_id : 0;
  }

  getIndustryTypeIdByName(name: string): number {
    if (!name) return 0;
    const type = this.industryTypes.find(t => t.industry_name === name);
    return type ? type.industry_type_id : 0;
  }

  getCapacityUnitIdByName(name: string): number {
    if (!name) return 0;
    const unit = this.capacityUnits.find(u => u.capacity_unit_name === name);
    return unit ? unit.capacity_unit_id : 0;
  }

  getCategoryIdByName(name: string): number {
    if (!name) return 0;
    const category = this.brandCategories.find(c => c.category_name === name);
    return category ? category.category_id : 0;
  }

  getSubCategoryIdByName(name: string): number {
    if (!name) return 0;
    const subCategory = this.brandSubCategories.find(s => s.category_name === name);
    return subCategory ? subCategory.category_id : 0;
  }

  // ==================== HELPER METHODS TO GET NAMES FROM IDS ====================

  getManufacturerTypeName(id: number): string {
    if (!id) return '';
    const type = this.manufacturerTypes.find(t => t.manufacturer_type_id === id);
    return type ? type.manufacturer_type_name : '';
  }

  getStateName(id: number): string {
    if (!id) return '';
    const state = this.states.find(s => s.state_id === id);
    return state ? state.state_name : '';
  }

  getCountryName(id: number): string {
    if (!id) return '';
    const country = this.countries.find(c => c.country_id === id);
    return country ? country.country_name : '';
  }

  getTaxRegistrationTypeName(id: number): string {
    if (!id) return '';
    const type = this.taxRegistrationTypes.find(t => t.tax_registration_type_id === id);
    return type ? type.tax_registration_name : '';
  }

  getIndustryTypeName(id: number): string {
    if (!id) return '';
    const type = this.industryTypes.find(t => t.industry_type_id === id);
    return type ? type.industry_name : '';
  }

  getCapacityUnitName(id: number): string {
    if (!id) return '';
    const unit = this.capacityUnits.find(u => u.capacity_unit_id === id);
    return unit ? unit.capacity_unit_name : '';
  }

  getCategoryName(id: number): string {
    if (!id) return '';
    const category = this.brandCategories.find(c => c.category_id === id);
    return category ? category.category_name : '';
  }

  getSubCategoryName(id: number): string {
    if (!id) return '';
    const subCategory = this.brandSubCategories.find(s => s.category_id === id);
    return subCategory ? subCategory.category_name : '';
  }

  // Helper to get category name from ID (for brand addition)
  getCategoryNameFromId(categoryId: string): string {
    console.log('🔍 getCategoryNameFromId called with ID:', categoryId);
    if (!categoryId) {
      console.log('⚠️ Category ID is empty');
      return '';
    }
    const category = this.brandCategories.find(c => c.category_id === parseInt(categoryId));
    console.log('📋 Found category:', category);
    return category ? category.category_name : categoryId;
  }

  // Helper to get subcategory name from ID (for brand addition)
  getSubCategoryNameFromId(subCategoryId: string): string {
    console.log('🔍 getSubCategoryNameFromId called with ID:', subCategoryId);
    if (!subCategoryId) {
      console.log('⚠️ SubCategory ID is empty');
      return '';
    }
    let subCategory = this.filteredSubCategories.find(s => s.category_id === parseInt(subCategoryId));
    if (!subCategory) {
      subCategory = this.brandSubCategories.find(s => s.category_id === parseInt(subCategoryId));
    }
    console.log('📋 Found subcategory:', subCategory);
    return subCategory ? subCategory.category_name : subCategoryId;
  }

  // ==================== PARSE ID HELPER ====================
  
  parseId(value: any): number {
    if (!value) return 0;
    const parsed = parseInt(value);
    return isNaN(parsed) ? 0 : parsed;
  }

  // ==================== DROPDOWN LOADING ====================

  loadDropdowns(): void {
    console.log('🔄 Loading dropdowns...');
    this.isLoadingDropdowns = true;
    
    // Load manufacturer types
    this.manufacturerService.getmanufacturertypes().subscribe({
      next: (res: any) => {
        console.log('✅ Manufacturer Types loaded:', res);
        if (res.status && res.data) {
          this.manufacturerTypes = res.data;
        }
        this.isLoadingDropdowns = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading manufacturer types:', err);
        this.snackBar.open("Error loading manufacturer types", "Ok", { duration: 2000 });
        this.isLoadingDropdowns = false;
        this.cdr.detectChanges();
      }
    });

    // Load industry types
    this.manufacturerService.getindustrytypes().subscribe({
      next: (res: any) => {
        console.log('✅ Industry Types loaded:', res);
        if (res.status && res.data) {
          this.industryTypes = res.data;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading industry types:', err);
        this.snackBar.open("Error loading industry types", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });

    // Load capacity units
    this.manufacturerService.getcapacityunits().subscribe({
      next: (res: any) => {
        console.log('✅ Capacity Units loaded:', res);
        if (res.status && res.data) {
          this.capacityUnits = res.data;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading capacity units:', err);
        this.snackBar.open("Error loading capacity units", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });

    // Load countries
    this.manufacturerService.getcountries().subscribe({
      next: (res: any) => {
        console.log('✅ Countries loaded:', res);
        if (res.status && res.data) {
          this.countries = res.data;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading countries:', err);
        this.snackBar.open("Error loading countries", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });

    // Load tax registration types
    this.manufacturerService.gettaxregistrationtypes().subscribe({
      next: (res: any) => {
        console.log('✅ Tax Registration Types loaded:', res);
        if (res.status && res.data) {
          this.taxRegistrationTypes = res.data;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading tax registration types:', err);
        this.snackBar.open("Error loading tax registration types", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });

    // Load brand categories
    this.categoryService.getCategories().subscribe({
      next: (res: any) => {
        console.log('✅ Brand Categories loaded:', res);
        if (res.status && res.data) {
          this.brandCategories = res.data;
          console.log('📋 Brand Categories array:', this.brandCategories);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading brand categories:', err);
        this.snackBar.open("Error loading brand categories", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });
  }

  onCountryChange(event: Event): void {
    const countryId = this.parseId((event.target as HTMLSelectElement).value);
    this.manufacturerForm.get('address.state')?.setValue('');
    this.states = [];
    this.hasLoadedStates = false;
    if (countryId > 0) {
      this.loadStatesForCountry(countryId);
    }
  }

  private loadStatesForCountry(countryId: number, onLoaded?: () => void, onError?: () => void): void {
    this.isLoadingStates = true;
    this.hasLoadedStates = false;
    this.states = [];
    this.manufacturerService.getstates(countryId).subscribe({
      next: (res: any) => {
        if (!res.status || !Array.isArray(res.data)) {
          this.isLoadingStates = false;
          this.snackBar.open(res.message || 'Could not load states.', 'Close', { duration: 3000 });
          onError?.();
          this.cdr.detectChanges();
          return;
        }
        this.states = res.data;
        this.isLoadingStates = false;
        this.hasLoadedStates = true;
        onLoaded?.();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('❌ Error loading states:', err);
        this.isLoadingStates = false;
        this.hasLoadedStates = false;
        this.snackBar.open('Error loading states. Please try again.', 'Close', { duration: 3000 });
        onError?.();
        this.cdr.detectChanges();
      }
    });
  }

  // Load sub-categories based on selected category ID
  loadSubCategoriesByCategory(categoryId: number): void {
    console.log('🔄 Loading sub-categories for category ID:', categoryId);
    this.isLoadingSubCategories = true;
    this.selectedCategoryId = categoryId;
    
    this.categoryService.getSubCategories(categoryId).subscribe({
      next: (res: any) => {
        console.log('✅ SubCategories loaded for category:', categoryId, res);
        if (res.status && res.data) {
          this.brandSubCategories = res.data;
          
          const filtered = res.data.filter((sub: any) => sub.category_id === categoryId);
          if (filtered.length > 0) {
            this.filteredSubCategories = filtered;
            console.log('📋 Filtered SubCategories (by category_id):', this.filteredSubCategories);
          } else {
            this.filteredSubCategories = res.data;
            console.log('📋 Using all SubCategories (no category_id match):', this.filteredSubCategories);
          }
        } else {
          this.brandSubCategories = [];
          this.filteredSubCategories = [];
        }
        this.isLoadingSubCategories = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ Error loading sub categories:', err);
        this.snackBar.open("Error loading sub categories", "Ok", { duration: 2000 });
        this.brandSubCategories = [];
        this.filteredSubCategories = [];
        this.isLoadingSubCategories = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Handle category change from dropdown
  onCategoryChange(event: any): void {
    const categoryId = parseInt(event.target.value);
    console.log('🔄 Category changed to ID:', categoryId);
    if (categoryId) {
      this.loadSubCategoriesByCategory(categoryId);
    } else {
      this.brandSubCategories = [];
      this.filteredSubCategories = [];
      this.selectedCategoryId = null;
      this.cdr.detectChanges();
    }
  }

  // ==================== DATA MAPPING ====================

  mapBackendToFrontend(data: any): IManufacturer {
    console.log('🔄 Mapping backend to frontend:', data);
    
    // Map brands from API format to frontend format
    const mappedBrands = (data.brands || []).map((brand: any) => ({
      id: brand.manufacturer_brand_id || brand.id,
      brandName: brand.brand_name || brand.brandName || '',
      brand_name: brand.brand_name || '',
      description: brand.description || '',
      category: brand.category_id || 0,  // Store the ID, not the name
      subCategory: brand.sub_category_id || 0,  // Store the ID, not the name
      logo: brand.logo_path || brand.logo || '',
      status: brand.is_active !== undefined ? (brand.is_active ? 'active' : 'inactive') : (brand.status || 'active'),
      createdAt: brand.created_date ? new Date(brand.created_date) : new Date(),
      brandCode: brand.brand_code,
      website: brand.website,
      is_active: brand.is_active,
      _original: brand
    }));
    
    return {
      id: data.manufacturer_id,
      manufacturerCode: data.manufacturer_code,
      basicDetails: {
        manufacturerName: data.manufacturer_name,
        manufacturerType: data.manufacturer_type,
        businessName: data.business_name,
        description: data.description,
        website: data.website
      },
      contact: {
        contactPerson: data.contact_person,
        contactNumber: data.contact_number,
        alternateContact: data.alternate_contact || '',
        email: data.email
      },
      address: {
        address: data.address,
        area: data.area,
        landmark: data.landmark,
        city: data.city,
        district: data.district,
        state: data.state,
        country: data.country,
        pincode: data.pincode
      },
      legalTax: {
        gstNumber: data.gst_number,
        panNumber: data.pan_number,
        taxRegistrationType: data.tax_registration_type,
        businessRegistrationNumber: data.business_registration_number
      },
      manufacturing: {
        industryType: data.industry_type,
        manufacturingCapability: data.manufacturing_capability,
        productionCapacity: data.production_capacity,
        capacityUnit: data.capacity_unit
      },
      brands: mappedBrands,
      documents: {
        gstCertificate: '',
        panCertificate: '',
        manufacturingLicense: '',
        qualityCertificate: ''
      },
      status: data.status,
      createdBy: data.created_by,
      createdAt: new Date(data.created_date),
      modifiedBy: data.modified_by,
      modifiedAt: data.modified_date ? new Date(data.modified_date) : null,
      isDeleted: data.is_deleted
    };
  }

  // ==================== FORM INITIALIZATION ====================

  initializeForm(): void {
    console.log('🔄 Initializing form');
    this.manufacturerForm = this.fb.group({
      basicDetails: this.fb.group({
        manufacturerName: ['', Validators.required],
        manufacturerType: ['', Validators.required],
        businessName: [''],
        description: [''],
        website: ['']
      }),
      contact: this.fb.group({
        contactPerson: ['', Validators.required],
        contactNumber: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
        alternateContact: [''],
        email: ['', [Validators.required, Validators.email]]
      }),
      address: this.fb.group({
        address: [''],
        area: [''],
        landmark: [''],
        city: [''],
        district: [''],
        state: [''],
        country: [''],
        pincode: ['', [Validators.pattern('^[0-9]{6}$')]]
      }),
      legalTax: this.fb.group({
        gstNumber: ['', [Validators.pattern('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$')]],
        panNumber: ['', [Validators.pattern('^[A-Z]{5}[0-9]{4}[A-Z]{1}$')]],
        taxRegistrationType: [''],
        businessRegistrationNumber: ['']
      }),
      manufacturing: this.fb.group({
        industryType: [''],
        manufacturingCapability: [''],
        productionCapacity: [0],
        capacityUnit: ['']
      }),
      brands: this.fb.array([]),
      documents: this.fb.group({
        gstCertificate: [''],
        panCertificate: [''],
        manufacturingLicense: [''],
        qualityCertificate: ['']
      })
    });
  }

  // ==================== API METHODS ====================

  loadManufacturers(): void {
    console.log('🔄 Loading manufacturers...');
    this.isLoading = true;
    this.errorMessage = '';

    this.manufacturerService.getallmanu().subscribe({
      next: (res: any) => {
        console.log('✅ Manufacturers loaded:', res);
        if (res.status && res.data) {
          this.manufacturers = res.data.map((item: any) => 
            this.mapBackendToFrontend(item)
          );
          console.log('📋 Manufacturers array:', this.manufacturers);
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          this.errorMessage = 'Failed to load manufacturers';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        console.error('❌ Error loading manufacturers:', error);
        this.errorMessage = error.message || 'Error loading manufacturers';
        this.snackBar.open("Error processing Request", "Ok", { duration: 2000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Get manufacturer details by ID for View/Edit
  getManufacturerDetails(manufacturer_id: number): void {
    console.log('🔄 Loading manufacturer details for ID:', manufacturer_id);
    this.isLoading = true;
    
    this.manufacturerService.getdetailsbyid(manufacturer_id).subscribe({
      next: (res: any) => {
        console.log('✅ Manufacturer details loaded:', res);
        if (res.status && res.data) {
          const manufacturer = this.mapBackendToFrontend(res.data);
          
          this.selectedManufacturer = manufacturer;
          
          const index = this.manufacturers.findIndex(m => m.id === manufacturer_id);
          if (index > -1) {
            this.manufacturers[index] = manufacturer;
          }
          
          const countryId = Number(res.data.country_id) || this.getCountryIdByName(manufacturer.address.country);
          const patchManufacturer = () => {
            this.patchForm(manufacturer, Number(res.data.country_id), Number(res.data.state_id));
            this.isLoading = false;
            this.cdr.detectChanges();
          };
          if (countryId > 0) {
            this.loadStatesForCountry(countryId, patchManufacturer, patchManufacturer);
          } else {
            patchManufacturer();
          }
        } else {
          this.snackBar.open('Failed to load manufacturer details', 'Close', { duration: 3000 });
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        console.error('❌ Error loading manufacturer details:', error);
        this.snackBar.open(error.message || 'Error loading manufacturer details', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== BRAND MANAGEMENT ====================

  get brands(): FormArray {
    return this.manufacturerForm.get('brands') as FormArray;
  }

  getBrandGroup(index: number): FormGroup {
    return this.brands.at(index) as FormGroup;
  }

  addNewBrand(
    brandName: HTMLInputElement,
    brandCategory: HTMLSelectElement,
    brandSubCategory: HTMLSelectElement,
    brandDescription: HTMLTextAreaElement,
    brandStatus: HTMLSelectElement
  ): void {
    console.log('🔄 Adding new brand...');
    
    const name = brandName.value.trim();
    const categoryId = brandCategory.value; // This is the ID
    const subCategoryId = brandSubCategory.value; // This is the ID
    const description = brandDescription.value.trim();
    const status = brandStatus.value;

    console.log('📋 Brand input values:', { name, categoryId, subCategoryId, description, status });

    if (!name) {
      this.snackBar.open('Brand Name is required', 'Close', { duration: 2000 });
      brandName.focus();
      return;
    }
    if (!categoryId) {
      this.snackBar.open('Please select a Category', 'Close', { duration: 2000 });
      brandCategory.focus();
      return;
    }
    if (!subCategoryId) {
      this.snackBar.open('Please select a Sub Category', 'Close', { duration: 2000 });
      brandSubCategory.focus();
      return;
    }

    // Store the IDs directly
    const brandForm = this.fb.group({
      brandName: [name, Validators.required],
      description: [description],
      category: [parseInt(categoryId) || 0, Validators.required], // Store as number ID
      subCategory: [parseInt(subCategoryId) || 0, Validators.required], // Store as number ID
      logo: [''],
      status: [status || 'active']
    });
    
    console.log('📋 Brand form created:', brandForm.value);
    
    this.brands.push(brandForm);
    console.log('📋 Brands array after push:', this.brands.value);
    
    this.showAddBrandForm = false;
    this.selectedCategoryId = null;
    this.brandSubCategories = [];
    this.filteredSubCategories = [];
    
    brandName.value = '';
    brandCategory.value = '';
    brandSubCategory.value = '';
    brandDescription.value = '';
    brandStatus.value = 'active';
    
    this.cdr.detectChanges();
    
    this.snackBar.open('Brand added successfully!', 'Close', { duration: 2000 });
  }

  removeBrand(index: number): void {
    console.log('🔄 Removing brand at index:', index);
    this.brands.removeAt(index);
    console.log('📋 Brands after removal:', this.brands.value);
    this.cdr.detectChanges();
  }

  toggleBrandStatus(index: number): void {
    console.log('🔄 Toggling brand status at index:', index);
    const brand = this.getBrandGroup(index);
    const currentStatus = brand.get('status')?.value;
    brand.patchValue({ status: currentStatus === 'active' ? 'inactive' : 'active' });
    console.log('📋 Brand status toggled to:', brand.get('status')?.value);
    this.cdr.detectChanges();
  }

  getBrandStatusClass(status: string): string {
    return status === 'active' ? 'status-approved' : 'status-draft';
  }

  // ==================== DOCUMENT MANAGEMENT ====================

  uploadDocument(docType: string, event: any): void {
    const file = event.target.files[0];
    if (file) {
      const formGroup = this.manufacturerForm.get('documents') as FormGroup;
      formGroup.patchValue({ [docType]: file.name });
      this.documentUploads[docType] = true;
      event.target.value = '';
      this.cdr.detectChanges();
    }
  }

  removeDocument(docType: string): void {
    const formGroup = this.manufacturerForm.get('documents') as FormGroup;
    formGroup.patchValue({ [docType]: '' });
    this.documentUploads[docType] = false;
    this.cdr.detectChanges();
  }

  isDocumentUploaded(docType: string): boolean {
    return this.documentUploads[docType] || false;
  }

  // ==================== TAB NAVIGATION ====================

  goToTab(tabNumber: number): void {
    console.log('🔄 Navigating to tab:', tabNumber);
    if (tabNumber < this.activeTab) {
      this.activeTab = tabNumber;
      this.cdr.detectChanges();
      return;
    }

    if (tabNumber > this.activeTab) {
      if (!this.validateCurrentTab()) {
        return;
      }
    }
    this.activeTab = tabNumber;
    this.cdr.detectChanges();
  }

  validateCurrentTab(): boolean {
    const currentTab = this.activeTab;
    let isValid = true;

    if (currentTab === 1) {
      const basicDetails = this.manufacturerForm.get('basicDetails');
      if (basicDetails?.invalid) {
        const manufacturerName = basicDetails.get('manufacturerName');
        const manufacturerType = basicDetails.get('manufacturerType');
        
        if (manufacturerName?.invalid) {
          manufacturerName.markAsTouched();
        }
        if (manufacturerType?.invalid) {
          manufacturerType.markAsTouched();
        }
        
        isValid = false;
        
        let errorMsg = 'Please fill in all required fields:\n';
        if (manufacturerName?.invalid) {
          errorMsg += '- Manufacturer Name is required\n';
        }
        if (manufacturerType?.invalid) {
          errorMsg += '- Manufacturer Type is required\n';
        }
        alert(errorMsg);
      }
    } else if (currentTab === 2) {
      const contact = this.manufacturerForm.get('contact');
      if (contact?.invalid) {
        const contactPerson = contact.get('contactPerson');
        const contactNumber = contact.get('contactNumber');
        const email = contact.get('email');
        
        if (contactPerson?.invalid) {
          contactPerson.markAsTouched();
        }
        if (contactNumber?.invalid) {
          contactNumber.markAsTouched();
        }
        if (email?.invalid) {
          email.markAsTouched();
        }
        
        isValid = false;
        
        let errorMsg = 'Please fill in all required fields:\n';
        if (contactPerson?.invalid) {
          errorMsg += '- Contact Person is required\n';
        }
        if (contactNumber?.invalid) {
          if (contactNumber.hasError('required')) {
            errorMsg += '- Contact Number is required\n';
          } else if (contactNumber.hasError('pattern')) {
            errorMsg += '- Contact Number must be a valid 10-digit number\n';
          }
        }
        if (email?.invalid) {
          if (email.hasError('required')) {
            errorMsg += '- Email is required\n';
          } else if (email.hasError('email')) {
            errorMsg += '- Please enter a valid email address\n';
          }
        }
        alert(errorMsg);
      }
    }

    this.cdr.detectChanges();
    return isValid;
  }

  // ==================== CRUD OPERATIONS ====================

  createManufacturer(): void {
    console.log('🔄 Creating new manufacturer');
    this.viewMode = 'create';
    this.selectedManufacturer = null;
    this.activeTab = 1;
    this.manufacturerForm.reset();
    this.brands.clear();
    this.showAddBrandForm = false;
    this.documentUploads = {
      gstCertificate: false,
      panCertificate: false,
      manufacturingLicense: false,
      qualityCertificate: false
    };
    this.manufacturerForm.enable();
    this.cdr.detectChanges();
  }

  editManufacturer(manufacturer: IManufacturer): void {
    console.log('🔄 Editing manufacturer:', manufacturer);
    this.viewMode = 'edit';
    this.selectedManufacturer = manufacturer;
    this.activeTab = 1;
    
    this.getManufacturerDetails(manufacturer.id);
  }

  viewManufacturer(manufacturer: IManufacturer): void {
    console.log('🔄 Viewing manufacturer:', manufacturer);
    this.viewMode = 'view';
    this.selectedManufacturer = manufacturer;
    this.activeTab = 1;
    
    this.getManufacturerDetails(manufacturer.id);
    
    this.manufacturerForm.disable();
  }

  patchForm(manufacturer: IManufacturer, countryIdFromApi?: number, stateIdFromApi?: number): void {
    console.log('🔄 Patching form with manufacturer data:', manufacturer);
    
    const manufacturerTypeId = this.getManufacturerTypeIdByName(manufacturer.basicDetails.manufacturerType);
    const stateId = stateIdFromApi || this.getStateIdByName(manufacturer.address.state);
    const countryId = countryIdFromApi || this.getCountryIdByName(manufacturer.address.country);
    const taxRegistrationTypeId = this.getTaxRegistrationTypeIdByName(manufacturer.legalTax.taxRegistrationType);
    const industryTypeId = this.getIndustryTypeIdByName(manufacturer.manufacturing.industryType);
    const capacityUnitId = this.getCapacityUnitIdByName(manufacturer.manufacturing.capacityUnit);

    this.manufacturerForm.patchValue({
      basicDetails: {
        manufacturerName: manufacturer.basicDetails.manufacturerName,
        manufacturerType: manufacturerTypeId,
        businessName: manufacturer.basicDetails.businessName,
        description: manufacturer.basicDetails.description,
        website: manufacturer.basicDetails.website
      },
      contact: {
        contactPerson: manufacturer.contact.contactPerson,
        contactNumber: manufacturer.contact.contactNumber,
        alternateContact: manufacturer.contact.alternateContact,
        email: manufacturer.contact.email
      },
      address: {
        address: manufacturer.address.address,
        area: manufacturer.address.area,
        landmark: manufacturer.address.landmark,
        city: manufacturer.address.city,
        district: manufacturer.address.district,
        state: stateId,
        country: countryId,
        pincode: manufacturer.address.pincode
      },
      legalTax: {
        gstNumber: manufacturer.legalTax.gstNumber,
        panNumber: manufacturer.legalTax.panNumber,
        taxRegistrationType: taxRegistrationTypeId,
        businessRegistrationNumber: manufacturer.legalTax.businessRegistrationNumber
      },
      manufacturing: {
        industryType: industryTypeId,
        manufacturingCapability: manufacturer.manufacturing.manufacturingCapability,
        productionCapacity: manufacturer.manufacturing.productionCapacity,
        capacityUnit: capacityUnitId
      },
      documents: manufacturer.documents
    });

    // Clear and rebuild brands
    this.brands.clear();
    console.log('📋 Brands to patch:', manufacturer.brands);
    
    manufacturer.brands.forEach((brand: any) => {
      console.log('📋 Processing brand:', brand);
      
      // Use the category and subCategory IDs directly
      const categoryId = brand.category || 0;  // This is already the ID
      const subCategoryId = brand.subCategory || 0;  // This is already the ID
      
      this.brands.push(this.fb.group({
        brandName: [brand.brandName || '', Validators.required],
        description: [brand.description || ''],
        category: [categoryId, Validators.required],  // Store as number
        subCategory: [subCategoryId, Validators.required],  // Store as number
        logo: [brand.logo || ''],
        status: [brand.status || 'active']
      }));
    });

    this.documentUploads = {
      gstCertificate: !!manufacturer.documents.gstCertificate,
      panCertificate: !!manufacturer.documents.panCertificate,
      manufacturingLicense: !!manufacturer.documents.manufacturingLicense,
      qualityCertificate: !!manufacturer.documents.qualityCertificate
    };

    console.log('📋 Brands after patch:', this.brands.value);
    this.cdr.detectChanges();
  }

  // ==================== SAVE DRAFT ====================

  saveManufacturer(): void {
    console.log('🔄 Saving manufacturer...');
    console.log('📋 Form valid:', this.manufacturerForm.valid);
    console.log('📋 Form errors:', this.manufacturerForm.errors);
    console.log('📋 Form value:', this.manufacturerForm.value);
    
    if (this.manufacturerForm.invalid) {
      this.manufacturerForm.markAllAsTouched();
      
      let errorMsg = 'Please fill in all required fields:\n';
      const controls = this.manufacturerForm.controls;
      for (const key in controls) {
        if (controls[key] instanceof FormGroup) {
          const group = controls[key] as FormGroup;
          for (const subKey in group.controls) {
            if (group.controls[subKey].invalid) {
              console.log(`❌ Invalid field: ${subKey}`, group.controls[subKey].errors);
              errorMsg += `- ${subKey} is required\n`;
            }
          }
        } else if (controls[key].invalid) {
          console.log(`❌ Invalid field: ${key}`, controls[key].errors);
          errorMsg += `- ${key} is required\n`;
        }
      }
      alert(errorMsg);
      return;
    }

    if (this.brands.length === 0) {
      alert('Please add at least one brand.');
      return;
    }

    const formValue = this.manufacturerForm.value;
    const brandValues = this.brands.value;
    
    console.log('📋 Form value:', formValue);
    console.log('📋 Brand values:', brandValues);

    const manufacturerData: IManufacturer = {
      id: this.selectedManufacturer?.id || Date.now(),
      manufacturerCode: this.selectedManufacturer?.manufacturerCode || `MFG-${String(Date.now()).padStart(5, '0')}`,
      basicDetails: formValue.basicDetails,
      contact: formValue.contact,
      address: formValue.address,
      legalTax: formValue.legalTax,
      manufacturing: formValue.manufacturing,
      brands: brandValues.map((b: any, index: number) => ({
        id: this.selectedManufacturer?.brands[index]?.id || Date.now() + index,
        brandName: b.brandName,
        description: b.description,
        category: b.category,
        subCategory: b.subCategory,
        logo: b.logo || '',
        status: b.status || 'active',
        createdAt: this.selectedManufacturer?.brands[index]?.createdAt || new Date()
      })),
      documents: formValue.documents,
      status: 'draft',
      createdBy: 1,
      createdAt: this.selectedManufacturer?.createdAt || new Date(),
      modifiedBy: null,
      modifiedAt: null,
      isDeleted: false
    };

    console.log('📋 Manufacturer data to save:', manufacturerData);

    if (this.viewMode === 'create') {
      this.manufacturers.unshift(manufacturerData);
      this.snackBar.open('Manufacturer saved as draft!', 'Close', { duration: 3000 });
    } else if (this.viewMode === 'edit') {
      const index = this.manufacturers.findIndex(m => m.id === this.selectedManufacturer?.id);
      if (index > -1) {
        this.manufacturers[index] = manufacturerData;
      }
      this.snackBar.open('Manufacturer updated as draft!', 'Close', { duration: 3000 });
    }

    this.cdr.detectChanges();
    this.cancelForm();
  }

  // ==================== CREATE MANUFACTURER ====================

  createManufacturerSubmit(): void {
    console.log('🔄 Creating new manufacturer...');
    console.log('📋 Form valid:', this.manufacturerForm.valid);
    console.log('📋 Form value:', this.manufacturerForm.value);
    
    if (this.manufacturerForm.invalid) {
      this.manufacturerForm.markAllAsTouched();
      
      let errorMsg = 'Please fill in all required fields:\n';
      const controls = this.manufacturerForm.controls;
      for (const key in controls) {
        if (controls[key] instanceof FormGroup) {
          const group = controls[key] as FormGroup;
          for (const subKey in group.controls) {
            if (group.controls[subKey].invalid) {
              console.log(`❌ Invalid field: ${subKey}`, group.controls[subKey].errors);
              errorMsg += `- ${subKey} is required\n`;
            }
          }
        } else if (controls[key].invalid) {
          console.log(`❌ Invalid field: ${key}`, controls[key].errors);
          errorMsg += `- ${key} is required\n`;
        }
      }
      alert(errorMsg);
      return;
    }

    if (this.brands.length === 0) {
      alert('Please add at least one brand.');
      return;
    }

    const documents = this.manufacturerForm.get('documents')?.value;
    const allDocsUploaded = documents.gstCertificate && 
                           documents.panCertificate && 
                           documents.manufacturingLicense && 
                           documents.qualityCertificate;

    if (!allDocsUploaded) {
      alert('Please upload all required documents.');
      return;
    }

    const formValue = this.manufacturerForm.value;
    const currentUserId = this.authService.currentUser()?.userid || 1;

    const payload = {
      manufacturer_name: formValue.basicDetails.manufacturerName,
      manufacturer_type_id: this.parseId(formValue.basicDetails.manufacturerType),
      business_name: formValue.basicDetails.businessName || '',
      description: formValue.basicDetails.description || '',
      website: formValue.basicDetails.website || '',
      
      contact_person: formValue.contact.contactPerson,
      contact_number: parseInt(formValue.contact.contactNumber) || 0,
      alternate_contact: formValue.contact.alternateContact ? parseInt(formValue.contact.alternateContact) : 0,
      email: formValue.contact.email,
      
      address: formValue.address.address || '',
      area: formValue.address.area || '',
      landmark: formValue.address.landmark || '',
      city: formValue.address.city || '',
      district: formValue.address.district || '',
      state_id: this.parseId(formValue.address.state),
      country_id: this.parseId(formValue.address.country),
      pincode: formValue.address.pincode || '',
      
      gst_number: formValue.legalTax.gstNumber || '',
      pan_number: formValue.legalTax.panNumber || '',
      tax_registration_type_id: this.parseId(formValue.legalTax.taxRegistrationType),
      business_registration_number: formValue.legalTax.businessRegistrationNumber || '',
      
      industry_type_id: this.parseId(formValue.manufacturing.industryType),
      manufacturing_capability: formValue.manufacturing.manufacturingCapability || '',
      production_capacity: parseFloat(formValue.manufacturing.productionCapacity) || 0,
      capacity_unit_id: this.parseId(formValue.manufacturing.capacityUnit),
      
      brands: this.brands.value.map((b: any) => ({
        brand_name: b.brandName,
        description: b.description || '',
        category_id: parseInt(b.category) || 0,
        sub_category_id: parseInt(b.subCategory) || 0,
        status: b.status === 'active' ? true : false
      })),
      
      status: 'submitted',
      created_by: currentUserId
    };

    console.log('📋 Manufacturer create payload:', JSON.stringify(payload, null, 2));

    const requiredIds = [
      { field: 'manufacturer_type_id', value: payload.manufacturer_type_id },
      { field: 'tax_registration_type_id', value: payload.tax_registration_type_id },
      { field: 'state_id', value: payload.state_id },
      { field: 'country_id', value: payload.country_id },
      { field: 'industry_type_id', value: payload.industry_type_id },
      { field: 'capacity_unit_id', value: payload.capacity_unit_id }
    ];

    const missingIds = requiredIds.filter(item => item.value === 0);
    if (missingIds.length > 0) {
      const missingFields = missingIds.map(item => item.field).join(', ');
      alert(`Please select valid values for: ${missingFields}`);
      console.log('❌ Missing/Invalid IDs:', missingIds);
      return;
    }

    this.isLoading = true;
    this.manufacturerService.createmanufacturer(payload).subscribe({
      next: (res: any) => {
        console.log('✅ Manufacturer created successfully:', res);
        if (res.status) {
          this.snackBar.open('Manufacturer submitted for approval!', 'Close', { duration: 3000 });
          this.loadManufacturers();
          this.cdr.detectChanges();
          this.cancelForm();
        } else {
          this.snackBar.open(res.message || 'Failed to create manufacturer', 'Close', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('❌ Error creating manufacturer:', error);
        this.snackBar.open(error.message || 'Error creating manufacturer', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== UPDATE MANUFACTURER ====================

  updateManufacturerSubmit(): void {
    console.log('🔄 Updating manufacturer...');
    console.log('📋 Form valid:', this.manufacturerForm.valid);
    console.log('📋 Form value:', this.manufacturerForm.value);
    
    if (!this.selectedManufacturer) {
      this.snackBar.open('No manufacturer selected for update', 'Close', { duration: 3000 });
      return;
    }

    if (this.manufacturerForm.invalid) {
      this.manufacturerForm.markAllAsTouched();
      
      let errorMsg = 'Please fill in all required fields:\n';
      const controls = this.manufacturerForm.controls;
      for (const key in controls) {
        if (controls[key] instanceof FormGroup) {
          const group = controls[key] as FormGroup;
          for (const subKey in group.controls) {
            if (group.controls[subKey].invalid) {
              console.log(`❌ Invalid field: ${subKey}`, group.controls[subKey].errors);
              errorMsg += `- ${subKey} is required\n`;
            }
          }
        } else if (controls[key].invalid) {
          console.log(`❌ Invalid field: ${key}`, controls[key].errors);
          errorMsg += `- ${key} is required\n`;
        }
      }
      alert(errorMsg);
      return;
    }

    if (this.brands.length === 0) {
      alert('Please add at least one brand.');
      return;
    }

    // Validate brand categories
    for (let i = 0; i < this.brands.value.length; i++) {
      const brand = this.brands.value[i];
      if (!brand.category || brand.category === 0 || brand.category === '0') {
        this.snackBar.open(`Brand "${brand.brandName}" has no category selected. Please select a valid category.`, 'Close', { duration: 3000 });
        this.activeTab = 6;
        this.cdr.detectChanges();
        return;
      }
      if (!brand.subCategory || brand.subCategory === 0 || brand.subCategory === '0') {
        this.snackBar.open(`Brand "${brand.brandName}" has no sub-category selected. Please select a valid sub-category.`, 'Close', { duration: 3000 });
        this.activeTab = 6;
        this.cdr.detectChanges();
        return;
      }
    }

    const documents = this.manufacturerForm.get('documents')?.value;
    const allDocsUploaded = documents.gstCertificate && 
                           documents.panCertificate && 
                           documents.manufacturingLicense && 
                           documents.qualityCertificate;

    if (!allDocsUploaded) {
      alert('Please upload all required documents.');
      return;
    }

    const formValue = this.manufacturerForm.value;
    const currentUserId = this.authService.currentUser()?.userid || 1;

    const payload = {
      manufacturer_id: this.selectedManufacturer.id,
      manufacturer_name: formValue.basicDetails.manufacturerName,
      manufacturer_type_id: this.parseId(formValue.basicDetails.manufacturerType),
      business_name: formValue.basicDetails.businessName || '',
      description: formValue.basicDetails.description || '',
      website: formValue.basicDetails.website || '',
      
      contact_person: formValue.contact.contactPerson,
      contact_number: parseInt(formValue.contact.contactNumber) || 0,
      alternate_contact: formValue.contact.alternateContact ? parseInt(formValue.contact.alternateContact) : 0,
      email: formValue.contact.email,
      
      address: formValue.address.address || '',
      area: formValue.address.area || '',
      landmark: formValue.address.landmark || '',
      city: formValue.address.city || '',
      district: formValue.address.district || '',
      state_id: this.parseId(formValue.address.state),
      country_id: this.parseId(formValue.address.country),
      pincode: formValue.address.pincode || '',
      
      gst_number: formValue.legalTax.gstNumber || '',
      pan_number: formValue.legalTax.panNumber || '',
      tax_registration_type_id: this.parseId(formValue.legalTax.taxRegistrationType),
      business_registration_number: formValue.legalTax.businessRegistrationNumber || '',
      
      industry_type_id: this.parseId(formValue.manufacturing.industryType),
      manufacturing_capability: formValue.manufacturing.manufacturingCapability || '',
      production_capacity: parseFloat(formValue.manufacturing.productionCapacity) || 0,
      capacity_unit_id: this.parseId(formValue.manufacturing.capacityUnit),
      
      brands: this.brands.value.map((b: any) => ({
        brand_name: b.brandName,
        description: b.description || '',
        category_id: parseInt(b.category) || 0,
        sub_category_id: parseInt(b.subCategory) || 0,
        status: b.status === 'active' ? true : false
      })),
      
      status: 'submitted',
      created_by: currentUserId
    };

    console.log('📋 Manufacturer update payload:', JSON.stringify(payload, null, 2));

    const requiredIds = [
      { field: 'manufacturer_type_id', value: payload.manufacturer_type_id },
      { field: 'tax_registration_type_id', value: payload.tax_registration_type_id },
      { field: 'state_id', value: payload.state_id },
      { field: 'country_id', value: payload.country_id },
      { field: 'industry_type_id', value: payload.industry_type_id },
      { field: 'capacity_unit_id', value: payload.capacity_unit_id }
    ];

    const missingIds = requiredIds.filter(item => item.value === 0);
    if (missingIds.length > 0) {
      const missingFields = missingIds.map(item => item.field).join(', ');
      alert(`Please select valid values for: ${missingFields}`);
      console.log('❌ Missing/Invalid IDs:', missingIds);
      return;
    }

    this.isLoading = true;
    this.manufacturerService.updateManufacturer(payload).subscribe({
      next: (res: any) => {
        console.log('✅ Manufacturer updated successfully:', res);
        if (res.status) {
          this.snackBar.open('Manufacturer updated and submitted for approval!', 'Close', { duration: 3000 });
          this.loadManufacturers();
          this.cdr.detectChanges();
          this.cancelForm();
        } else {
          this.snackBar.open(res.message || 'Failed to update manufacturer', 'Close', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('❌ Error updating manufacturer:', error);
        this.snackBar.open(error.message || 'Error updating manufacturer', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

deleteManufacturer(id: number): void {
  console.log('🔄 Deleting manufacturer ID:', id);

  if (!confirm('Are you sure you want to delete this manufacturer?')) {
    return;
  }

  const payload = {
    manufacturer_id: id,
    modified_by: this.authService.currentUser()?.userid
  };

  this.manufacturerService.deleteManufacturer(payload).subscribe({
    next: (response: any) => {

      console.log('Delete manufacturer response:', response);

      if (response?.status === true) {

        // Remove from UI after successful backend deletion
        this.manufacturers = this.manufacturers.filter(
          m => m.id !== id
        );

        this.snackBar.open(
          'Manufacturer and associated brands deleted successfully!',
          'Close',
          {
            duration: 3000
          }
        );

        this.cdr.detectChanges();

        // Close/reset form
        this.cancelForm();
      } else {

        this.snackBar.open(
          response?.message || 'Failed to delete manufacturer.',
          'Close',
          {
            duration: 3000
          }
        );
      }
    },

    error: (error) => {

      console.error(
        '❌ Error deleting manufacturer:',
        error
      );

      this.snackBar.open(
        'Failed to delete manufacturer. Please try again.',
        'Close',
        {
          duration: 3000
        }
      );
    }
  });
}

  cancelForm(): void {
    console.log('🔄 Canceling form, returning to list view');
    this.viewMode = 'list';
    this.selectedManufacturer = null;
    this.activeTab = 1;
    this.showAddBrandForm = false;
    this.manufacturerForm.enable();
    this.initializeForm();
    this.cdr.detectChanges();
  }

  // ==================== UTILITY METHODS ====================

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      draft: 'status-draft',
      submitted: 'status-submitted',
      approved: 'status-approved',
      rejected: 'status-rejected'
    };
    return classes[status] || '';
  }

  getStatusBadge(status: string): string {
    const badges: Record<string, string> = {
      draft: 'Draft',
      submitted: 'Submitted',
      approved: 'Approved',
      rejected: 'Rejected'
    };
    return badges[status] || status;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      draft: 'edit_note',
      submitted: 'schedule',
      approved: 'check_circle',
      rejected: 'cancel'
    };
    return icons[status] || 'help';
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      draft: '#94a3b8',
      submitted: '#3b82f6',
      approved: '#22c55e',
      rejected: '#ef4444'
    };
    return colors[status] || '#94a3b8';
  }

  get totalManufacturers(): number { 
    return this.manufacturers ? this.manufacturers.length : 0; 
  }
  
  get activeManufacturers(): number { 
    return this.manufacturers ? this.manufacturers.filter(m => m.status === 'approved').length : 0; 
  }
  
  get pendingManufacturers(): number { 
    return this.manufacturers ? this.manufacturers.filter(m => m.status === 'submitted').length : 0; 
  }
  
  get draftManufacturers(): number { 
    return this.manufacturers ? this.manufacturers.filter(m => m.status === 'draft').length : 0; 
  }

  get statusStats(): { [key: string]: number } {
    if (!this.manufacturers || this.manufacturers.length === 0) {
      return {};
    }
    const stats: { [key: string]: number } = {};
    this.manufacturers.forEach(m => {
      stats[m.status] = (stats[m.status] || 0) + 1;
    });
    return stats;
  }

  get filteredManufacturers(): IManufacturer[] {
    if (!this.manufacturers || !this.searchTerm) return this.manufacturers || [];
    const term = this.searchTerm.toLowerCase();
    return this.manufacturers.filter(m => 
      m.basicDetails.manufacturerName.toLowerCase().includes(term) ||
      m.basicDetails.manufacturerType.toLowerCase().includes(term) ||
      m.basicDetails.businessName.toLowerCase().includes(term) ||
      m.manufacturerCode.toLowerCase().includes(term) ||
      m.contact.contactPerson.toLowerCase().includes(term)
    );
  }

  hasFieldError(section: string, field: string): boolean {
    const control = this.manufacturerForm.get(`${section}.${field}`);
    return control ? control.invalid && control.touched : false;
  }

  getFieldError(section: string, field: string): string {
    const control = this.manufacturerForm.get(`${section}.${field}`);
    if (!control) return '';
    
    if (control.hasError('required')) {
      return 'This field is required';
    }
    if (control.hasError('email')) {
      return 'Please enter a valid email';
    }
    if (control.hasError('pattern')) {
      if (field === 'contactNumber') return 'Please enter a valid 10-digit phone number';
      if (field === 'pincode') return 'Please enter a valid 6-digit pincode';
      if (field === 'gstNumber') return 'Please enter a valid GST number';
      if (field === 'panNumber') return 'Please enter a valid PAN number';
      return 'Invalid format';
    }
    return '';
  }

  isFormValid(): boolean {
    return this.manufacturerForm.valid && this.brands.length > 0;
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  refreshView(): void {
    this.cdr.detectChanges();
  }

  getStatusKeys(): string[] {
    return Object.keys(this.statusStats || {});
  }

  getStatusCount(status: string): number {
    return (this.statusStats && this.statusStats[status]) || 0;
  }
}