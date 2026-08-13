import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { ManufacturerServices } from '../../services/manufacturer/manufacturer';
import { MatSnackBar } from '@angular/material/snack-bar';
import { WarehouseService } from '../../services/warehouses/warehouses';


export interface IBrand {
brand_name: any;
  id: number;
  brandName: string;
  description: string;
  category: string;
  subCategory: string;
  logo: string;
  status: 'active' | 'inactive';
  createdAt: Date;
}

// Backend response interface
export interface IManufacturerResponse {
  manufacturer_id: number;
  manufacturer_code: string;
  manufacturer_name: string;
  manufacturer_type: string;
  business_name: string;
  description: string;
  website: string;
  contact_person: string;
  contact_number: string;
  alternate_contact: string;
  email: string;
  address: string;
  area: string;
  landmark: string;
  city: string;
  district: string;
  state: string;
  country: string;
  pincode: string;
  gst_number: string;
  pan_number: string;
  tax_registration_type: string;
  business_registration_number: string;
  industry_type: string;
  manufacturing_capability: string;
  production_capacity: number;
  capacity_unit: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  created_by: number;
  created_date: string;
  modified_by: number | null;
  modified_date: string | null;
  is_deleted: boolean;
  brands?: IBrand[];
}

// Frontend interface
export interface IManufacturer {
  id: number;
  manufacturerCode: string;
  basicDetails: {
    manufacturerName: string;
    manufacturerType: string;
    businessName: string;
    description: string;
    website: string;
  };
  contact: {
    contactPerson: string;
    contactNumber: string;
    alternateContact: string;
    email: string;
  };
  address: {
    address: string;
    area: string;
    landmark: string;
    city: string;
    district: string;
    state: string;
    country: string;
    pincode: string;
  };
  legalTax: {
    gstNumber: string;
    panNumber: string;
    taxRegistrationType: string;
    businessRegistrationNumber: string;
  };
  manufacturing: {
    industryType: string;
    manufacturingCapability: string;
    productionCapacity: number;
    capacityUnit: string;
  };
  brands: IBrand[];
  documents: {
    gstCertificate: string;
    panCertificate: string;
    manufacturingLicense: string;
    qualityCertificate: string;
  };
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  createdBy: number;
  createdAt: Date;
  modifiedBy: number | null;
  modifiedAt: Date | null;
  isDeleted: boolean;
}


@Component({
  selector: 'app-manufacturer',
  imports: [CommonModule, ReactiveFormsModule,FormsModule],
  templateUrl: './manufacturer.html',
  styleUrl: './manufacturer.css',
})
export class Manufacturer {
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
  
  // Dropdown options
  manufacturerTypes = ['Food Manufacturer', 'Food & Beverage Manufacturer', 'Electronics Manufacturer', 
                        'Pharmaceutical Manufacturer', 'Textile Manufacturer', 'Automotive Manufacturer'];
  industryTypes = ['Food & FMCG', 'Food & Beverage', 'Electronics', 'Pharmaceutical', 'Textile', 'Automotive', 'Chemical'];
  capacityUnits = ['KG/Month', 'Tonnes/Month', 'UNITS/Month', 'Liters/Month', 'Meters/Month'];
  countries = ['India', 'USA', 'UK', 'Canada', 'Australia', 'Germany'];
  states = ['Maharashtra', 'Gujarat', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Uttar Pradesh', 'Telangana', 'Haryana'];
  taxRegistrationTypes = ['GST', 'GST Registered', 'GST Unregistered', 'Composition Scheme'];
  brandCategories = ['Snacks', 'Beverages', 'Dairy', 'Bakery', 'Confectionery', 'Frozen Foods', 'Health Foods'];
  brandSubCategories = ['Potato Chips', 'Cookies', 'Soft Drinks', 'Juices', 'Biscuits', 'Cakes', 'Ice Cream'];
  
  // Brand management
  showAddBrandForm: boolean = false;
  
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
    private manufacturerService: ManufacturerServices
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadManufacturers();
  }

  // ==================== DATA MAPPING ====================

  // Convert backend response to frontend format
  mapBackendToFrontend(data: IManufacturerResponse): IManufacturer {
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
      brands: data.brands || [],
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
        country: ['India'],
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
        capacityUnit: ['KG/Month']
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
    this.isLoading = true;
    this.errorMessage = '';

    this.manufacturerService.getallmanu().subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          this.manufacturers = res.data.map((item: IManufacturerResponse) => 
            this.mapBackendToFrontend(item)
          );
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          this.errorMessage = 'Failed to load manufacturers';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        this.errorMessage = error.message || 'Error loading manufacturers';
        this.snackBar.open("Error processing Request", "Ok", { duration: 2000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Get manufacturer details by ID for View/Edit
  getManufacturerDetails(manufacturer_id: number): void {
    this.isLoading = true;
    
    this.manufacturerService.getdetailsbyid(manufacturer_id).subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          const manufacturer = this.mapBackendToFrontend(res.data);
          
          // Store the full details in the selectedManufacturer
          this.selectedManufacturer = manufacturer;
          
          // Also update the manufacturer in the list if it exists
          const index = this.manufacturers.findIndex(m => m.id === manufacturer_id);
          if (index > -1) {
            this.manufacturers[index] = manufacturer;
          }
          
          // Patch the form with the details
          this.patchForm(manufacturer);
          
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          this.snackBar.open('Failed to load manufacturer details', 'Close', { duration: 3000 });
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        this.snackBar.open(error.message || 'Error loading manufacturer details', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== UI METHODS ====================

  // Brand management
  get brands(): FormArray {
    return this.manufacturerForm.get('brands') as FormArray;
  }

  getBrandGroup(index: number): FormGroup {
    return this.brands.at(index) as FormGroup;
  }

  addNewBrand(): void {
    const brandForm = this.fb.group({
      brandName: ['', Validators.required],
      description: [''],
      category: ['', Validators.required],
      subCategory: ['', Validators.required],
      logo: [''],
      status: ['active']
    });
    this.brands.push(brandForm);
    this.showAddBrandForm = false;
    this.cdr.detectChanges();
  }

  removeBrand(index: number): void {
    this.brands.removeAt(index);
    this.cdr.detectChanges();
  }

  toggleBrandStatus(index: number): void {
    const brand = this.getBrandGroup(index);
    const currentStatus = brand.get('status')?.value;
    brand.patchValue({ status: currentStatus === 'active' ? 'inactive' : 'active' });
    this.cdr.detectChanges();
  }

  getBrandStatusClass(status: string): string {
    return status === 'active' ? 'status-approved' : 'status-draft';
  }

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

  goToTab(tabNumber: number): void {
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
    this.viewMode = 'edit';
    this.selectedManufacturer = manufacturer;
    this.activeTab = 1;
    
    // Call API to get full details
    this.getManufacturerDetails(manufacturer.id);
  }

  viewManufacturer(manufacturer: IManufacturer): void {
    this.viewMode = 'view';
    this.selectedManufacturer = manufacturer;
    this.activeTab = 1;
    
    // Call API to get full details
    this.getManufacturerDetails(manufacturer.id);
    
    // Disable the form for view mode
    this.manufacturerForm.disable();
  }

  patchForm(manufacturer: IManufacturer): void {
    this.manufacturerForm.patchValue({
      basicDetails: {
        manufacturerName: manufacturer.basicDetails.manufacturerName,
        manufacturerType: manufacturer.basicDetails.manufacturerType,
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
        state: manufacturer.address.state,
        country: manufacturer.address.country,
        pincode: manufacturer.address.pincode
      },
      legalTax: {
        gstNumber: manufacturer.legalTax.gstNumber,
        panNumber: manufacturer.legalTax.panNumber,
        taxRegistrationType: manufacturer.legalTax.taxRegistrationType,
        businessRegistrationNumber: manufacturer.legalTax.businessRegistrationNumber
      },
      manufacturing: {
        industryType: manufacturer.manufacturing.industryType,
        manufacturingCapability: manufacturer.manufacturing.manufacturingCapability,
        productionCapacity: manufacturer.manufacturing.productionCapacity,
        capacityUnit: manufacturer.manufacturing.capacityUnit
      },
      documents: manufacturer.documents
    });

    this.brands.clear();
    manufacturer.brands.forEach(brand => {
      this.brands.push(this.fb.group({
        brandName: [brand.brandName, Validators.required],
        description: [brand.description || ''],
        category: [brand.category || '', Validators.required],
        subCategory: [brand.subCategory || '', Validators.required],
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

    this.cdr.detectChanges();
  }

  saveManufacturer(): void {
    if (this.manufacturerForm.invalid) {
      this.manufacturerForm.markAllAsTouched();
      alert('Please fill in all required fields.');
      return;
    }

    if (this.brands.length === 0) {
      alert('Please add at least one brand.');
      return;
    }

    const formValue = this.manufacturerForm.value;
    const brandValues = this.brands.value;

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

    if (this.viewMode === 'create') {
      this.manufacturers.unshift(manufacturerData);
      this.snackBar.open('Manufacturer created successfully!', 'Close', { duration: 3000 });
    } else if (this.viewMode === 'edit') {
      const index = this.manufacturers.findIndex(m => m.id === this.selectedManufacturer?.id);
      if (index > -1) {
        this.manufacturers[index] = manufacturerData;
      }
      this.snackBar.open('Manufacturer updated successfully!', 'Close', { duration: 3000 });
    }

    this.cdr.detectChanges();
    this.cancelForm();
  }

  submitManufacturer(): void {
    if (this.manufacturerForm.invalid) {
      this.manufacturerForm.markAllAsTouched();
      alert('Please fill in all required fields.');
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

    this.saveManufacturer();
    
    const savedManufacturer = this.manufacturers.find(m => 
      m.id === (this.selectedManufacturer?.id || Date.now())
    );
    if (savedManufacturer) {
      savedManufacturer.status = 'submitted';
    }
    
    this.snackBar.open('Manufacturer submitted for approval!', 'Close', { duration: 3000 });
    this.cdr.detectChanges();
  }

  deleteManufacturer(id: number): void {
    if (confirm('Are you sure you want to delete this manufacturer?')) {
      this.manufacturers = this.manufacturers.filter(m => m.id !== id);
      this.snackBar.open('Manufacturer deleted successfully!', 'Close', { duration: 3000 });
      this.cdr.detectChanges();
      this.cancelForm();
    }
  }

  cancelForm(): void {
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

  // Quick metrics - fixed to use getters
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

  // Status stats - fixed as getter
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
