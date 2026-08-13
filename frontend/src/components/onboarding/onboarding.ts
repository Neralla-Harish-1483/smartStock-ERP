import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';
import { WarehouseService } from '../../services/warehouses/warehouses';
import { OnboardingService } from '../../services/onboarding/onbaording';

// ============================================
// INTERFACES
// ============================================
export interface OnboardingRequest {
  request_id: number;
  request_number: string;
  request_type: 'STORE' | 'SUPPLIER';
  // Store fields
  store_name?: string | null;
  store_type?: string | null;
  store_id?: number | null;
  // Supplier fields
  supplier_name?: string | null;
  supplier_type?: string | null;
  supplier_id?: number | null;
  business_name?: string | null;
  gst_number?: string | null;
  pan_number?: string | null;
  bank_name?: string | null;
  account_number?: string | null;
  ifsc_code?: string | null;
  payment_terms?: string | null;
  credit_limit?: number | null;
  credit_days?: number | null;
  lead_time?: number | null;
  minimum_order_value?: number | null;
  minimum_order_quantity?: number | null;
  estimated_monthly_spend?: number | null;
  expected_products?: string | null;
  // Common fields
  warehouse_id?: number | null;
  status: string;
  request_status: number;
  requested_by: number;
  requested_date: string;
  expected_opening_date?: string | null;
  opening_date?: string | null;
  progress: number;
  contact_person: string;
  contact_number: string;
  email: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  country: string;
  pincode: string;
  latitude?: string | null;
  longitude?: string | null;
  operating_hours?: string | null;
  justification?: string | null;
  admin_remarks?: string | null;
  created_by: number;
  created_date: string;
  modified_by?: number | null;
  modified_date?: string | null;
}

export interface Stats {
  pending: number;
  inProgress: number;
  completed: number;
  rejected: number;
  needMoreInfo: number;
  total: number;
  store: number;
  supplier: number;
}

@Component({
  selector: 'app-onboarding',
  imports: [CommonModule, FormsModule],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.css',
})
export class Onboarding implements OnInit {
  // ============================================
  // STATE
  // ============================================
  
  // Queue Data
  onboardingRequests: OnboardingRequest[] = [];
  filteredRequests: OnboardingRequest[] = [];
  
  // Tabs
  activeTab: string = 'all'; // 'all' | 'store' | 'supplier'
  
  // Selected Request
  selectedRequest: OnboardingRequest | null = null;
  showFormView: boolean = false;
  isViewOnly: boolean = false;
  
  // UI State
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  
  // Filters
  searchTerm: string = '';
  filterType: string = 'all';
  filterStatus: string = 'all';
  dateFrom: string = '';
  dateTo: string = '';
  
  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;
  totalItems: number = 0;
  
  // Statistics
  stats: Stats = {
    pending: 0,
    inProgress: 0,
    completed: 0,
    rejected: 0,
    needMoreInfo: 0,
    total: 0,
    store: 0,
    supplier: 0
  };

  // Form Data
  formData: any = {
    storeName: '',
    displayName: '',
    businessType: 'Retail Store',
    storeCode: '',
    description: '',
    ownerName: '',
    ownerEmail: '',
    ownerMobile: '',
    alternateMobile: '',
    username: '',
    addressLine1: '',
    addressLine2: '',
    area: '',
    landmark: '',
    city: '',
    district: '',
    state: '',
    country: 'India',
    pincode: '',
    latitude: 0,
    longitude: 0,
    deliveryRadius: 5,
    openingTime: '09:00 AM',
    closingTime: '09:00 PM',
    weeklyOff: 'none',
    is24x7: false,
    deliveryAvailable: true,
    pickupAvailable: true,
    minimumOrder: 0,
    deliveryCharge: 0,
    freeDeliveryAbove: 0,
    gstEnabled: true,
    paymentMethods: ['cash', 'upi'],
    bankAccount: '',
    expectedOpeningDate: '',
    visibleToCustomers: true,
    acceptOnlineOrders: true,
    autoAcceptOrders: true,
    returnPolicy: '',
    // Supplier specific
    gstNumber: '',
    panNumber: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    paymentTerms: '',
    creditLimit: 0,
    creditDays: 0,
    leadTime: 0,
    minimumOrderValue: 0,
    minimumOrderQuantity: 0,
    estimatedMonthlySpend: 0,
    expectedProducts: '',
    agreeTerms: false
  };

  // Math reference for template
  Math: any = Math;

  // ============================================
  // CONSTRUCTOR
  // ============================================
  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private authService: GetLoginFromTokenService,
    private storeService: StoreService,
    private warehouseService: WarehouseService,
    private onboardService: OnboardingService
  ) {}

  // ============================================
  // LIFECYCLE
  // ============================================
  ngOnInit(): void {
    this.loadOnboardingRequests();
  }

  // ============================================
  // DATA LOADING
  // ============================================
  
  loadOnboardingRequests(): void {
    this.isLoading = true;
    this.cdr.detectChanges();
    
    this.onboardService.onboardingRequest().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.onboardingRequests = this.mapApiResponseToRequests(res);
          this.updateStats();
          this.applyFilters();
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          this.snackBar.open('No onboarding requests found', 'Close', { duration: 3000 });
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading onboarding requests:', error);
        this.snackBar.open('Error loading requests. Please try again.', 'Close', { duration: 3000 });
        this.isLoading = false;
        this.loadMockData();
        this.cdr.detectChanges();
      }
    });
  }

  mapApiResponseToRequests(data: any): OnboardingRequest[] {
    const statusMap: { [key: number]: string } = {
      1: 'Draft',
      2: 'Submitted',
      3: 'Under Review',
      4: 'Need More Information',
      5: 'Approved',
      6: 'In Progress',
      7: 'Completed',
      8: 'Rejected',
      9: 'Cancelled'
    };

    const progressMap: { [key: number]: number } = {
      1: 0,
      2: 10,
      3: 25,
      4: 40,
      5: 60,
      6: 75,
      7: 100,
      8: 0,
      9: 0
    };

    let allRequests: OnboardingRequest[] = [];

    // Map Store Requests
    if (data.store_request && Array.isArray(data.store_request)) {
      const storeRequests = data.store_request.map((item: any) => ({
        request_id: item.request_id,
        request_number: item.request_number || `STORE-${String(item.request_id).padStart(6, '0')}`,
        request_type: 'STORE' as const,
        store_name: item.store_name || null,
        store_type: item.store_type || null,
        store_id: item.store_id || null,
        warehouse_id: item.warehouse_id || null,
        status: statusMap[item.request_status] || 'Approved',
        request_status: item.request_status || 5,
        requested_by: item.requested_by,
        requested_date: item.created_date,
        expected_opening_date: item.expected_opening_date || null,
        progress: progressMap[item.request_status] || 60,
        contact_person: item.contact_person || '',
        contact_number: item.contact_number || '',
        email: item.email || '',
        address_line1: item.address_line1 || '',
        address_line2: item.address_line2 || null,
        city: item.city || '',
        state: item.state || '',
        country: item.country || 'India',
        pincode: item.pincode || '',
        latitude: item.latitude || null,
        longitude: item.longitude || null,
        operating_hours: item.operating_hours || null,
        justification: item.justification || null,
        admin_remarks: item.admin_remarks || null,
        created_by: item.created_by,
        created_date: item.created_date,
        modified_by: item.modified_by || null,
        modified_date: item.modified_date || null
      }));
      allRequests = [...allRequests, ...storeRequests];
    }

    // Map Supplier Requests
    if (data.supplier_request && Array.isArray(data.supplier_request)) {
      const supplierRequests = data.supplier_request.map((item: any) => ({
        request_id: item.supplier_request_id,
        request_number: item.request_number || `SUPPLIER-${String(item.supplier_request_id).padStart(6, '0')}`,
        request_type: 'SUPPLIER' as const,
        supplier_name: item.supplier_name || null,
        supplier_type: item.supplier_type || null,
        supplier_id: item.supplier_id || null,
        business_name: item.business_name || null,
        gst_number: item.gst_number || null,
        pan_number: item.pan_number || null,
        bank_name: item.bank_name || null,
        account_number: item.account_number || null,
        ifsc_code: item.ifsc_code || null,
        payment_terms: item.payment_terms || null,
        credit_limit: item.credit_limit || null,
        credit_days: item.credit_days || null,
        lead_time: item.lead_time || null,
        minimum_order_value: item.minimum_order_value || null,
        minimum_order_quantity: item.minimum_order_quantity || null,
        estimated_monthly_spend: item.estimated_monthly_spend || null,
        expected_products: item.expected_products || null,
        warehouse_id: item.warehouse_id || null,
        status: statusMap[item.request_status] || 'Approved',
        request_status: item.request_status || 5,
        requested_by: item.requested_by,
        requested_date: item.created_date,
        expected_opening_date: null,
        progress: progressMap[item.request_status] || 60,
        contact_person: item.contact_person || '',
        contact_number: item.contact_number || '',
        email: item.email || '',
        address_line1: item.address_line1 || '',
        address_line2: item.address_line2 || null,
        city: item.city || '',
        state: item.state || '',
        country: item.country || 'India',
        pincode: item.pincode || '',
        latitude: null,
        longitude: null,
        operating_hours: null,
        justification: item.justification || null,
        admin_remarks: item.admin_remarks || null,
        created_by: item.created_by,
        created_date: item.created_date,
        modified_by: item.modified_by || null,
        modified_date: item.modified_date || null
      }));
      allRequests = [...allRequests, ...supplierRequests];
    }

    return allRequests;
  }

  loadMockData(): void {
    this.onboardingRequests = [
      {
        request_id: 21,
        request_number: 'SOR-000021',
        request_type: 'STORE',
        store_name: 'ABC Retail Store',
        store_type: 'Retail Store',
        warehouse_id: 8,
        status: 'In Progress',
        request_status: 6,
        requested_by: 4,
        requested_date: '2026-08-04T10:30:00',
        expected_opening_date: '2026-08-15',
        progress: 62,
        contact_person: 'Harish Kumar',
        contact_number: '9876543210',
        email: 'harish@example.com',
        address_line1: '123 Main Road',
        address_line2: 'Near City Center',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
        pincode: '560001',
        latitude: '12.9716',
        longitude: '77.5946',
        operating_hours: '09:00 AM - 09:00 PM',
        justification: 'Customer demand is increasing in Bangalore city.',
        admin_remarks: null,
        created_by: 4,
        created_date: '2026-08-04T10:30:00'
      },
      {
        request_id: 6,
        request_number: 'SUP-REQ-00006',
        request_type: 'SUPPLIER',
        supplier_name: 'Vinayak',
        supplier_type: 'Supplier',
        business_name: 'Sree Vinayak Suppliers',
        warehouse_id: 8,
        status: 'Approved',
        request_status: 5,
        requested_by: 4,
        requested_date: '2026-08-12T21:22:38',
        progress: 60,
        contact_person: 'Vinayak',
        contact_number: '9988776655',
        email: 'vinayak@gmail.com',
        address_line1: '8/646, Giddangi Street,Proddatur,KadapaDist, 516360.',
        address_line2: '',
        city: 'Proddatur',
        state: 'Andhra Pradesh',
        country: 'India',
        pincode: '516360',
        latitude: null,
        longitude: null,
        operating_hours: null,
        justification: 'Expansion of Suppliers',
        admin_remarks: null,
        created_by: 4,
        created_date: '2026-08-12T21:22:38'
      }
    ];
    this.updateStats();
    this.applyFilters();
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  // ============================================
  // STATISTICS
  // ============================================
  
  updateStats(): void {
    const requests = this.onboardingRequests;
    this.stats.pending = requests.filter(r => r.request_status === 2 || r.status === 'Submitted' || r.status === 'Pending Onboarding').length;
    this.stats.inProgress = requests.filter(r => r.request_status === 6 || r.status === 'In Progress').length;
    this.stats.completed = requests.filter(r => r.request_status === 7 || r.status === 'Completed').length;
    this.stats.rejected = requests.filter(r => r.request_status === 8 || r.status === 'Rejected').length;
    this.stats.needMoreInfo = requests.filter(r => r.request_status === 4 || r.status === 'Need More Information').length;
    this.stats.total = requests.length;
    this.stats.store = requests.filter(r => r.request_type === 'STORE').length;
    this.stats.supplier = requests.filter(r => r.request_type === 'SUPPLIER').length;
    this.cdr.detectChanges();
  }

  // ============================================
  // TABS
  // ============================================
  
  setActiveTab(tab: string): void {
    this.activeTab = tab;
    this.currentPage = 1;
    this.applyFilters();
  }

  // ============================================
  // FILTERS
  // ============================================
  
  applyFilters(): void {
    let filtered = [...this.onboardingRequests];
    
    // Tab filter
    if (this.activeTab === 'store') {
      filtered = filtered.filter(r => r.request_type === 'STORE');
    } else if (this.activeTab === 'supplier') {
      filtered = filtered.filter(r => r.request_type === 'SUPPLIER');
    }
    
    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(r => 
        r.request_number.toLowerCase().includes(term) ||
        (r.store_name && r.store_name.toLowerCase().includes(term)) ||
        (r.supplier_name && r.supplier_name.toLowerCase().includes(term)) ||
        r.contact_person.toLowerCase().includes(term) ||
        r.city.toLowerCase().includes(term)
      );
    }
    
    // Status filter
    if (this.filterStatus !== 'all') {
      filtered = filtered.filter(r => r.status === this.filterStatus || 
        (this.filterStatus === 'Pending Onboarding' && r.request_status === 2) ||
        (this.filterStatus === 'In Progress' && r.request_status === 6) ||
        (this.filterStatus === 'Completed' && r.request_status === 7) ||
        (this.filterStatus === 'Rejected' && r.request_status === 8) ||
        (this.filterStatus === 'Need More Information' && r.request_status === 4)
      );
    }
    
    // Date range
    if (this.dateFrom) {
      filtered = filtered.filter(r => new Date(r.requested_date) >= new Date(this.dateFrom));
    }
    if (this.dateTo) {
      filtered = filtered.filter(r => new Date(r.requested_date) <= new Date(this.dateTo));
    }
    
    this.filteredRequests = filtered;
    this.totalItems = filtered.length;
    
    // Reset pagination
    const totalPages = Math.ceil(this.totalItems / this.pageSize);
    if (this.currentPage > totalPages && totalPages > 0) {
      this.currentPage = totalPages;
    }
    this.cdr.detectChanges();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterType = 'all';
    this.filterStatus = 'all';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 1;
    this.applyFilters();
    this.cdr.detectChanges();
  }

  // ============================================
  // ACTIONS - OPEN ONBOARDING FORM
  // ============================================
  
  openOnboardingForm(request: OnboardingRequest, viewOnly: boolean = false): void {
  this.selectedRequest = request;
  this.showFormView = true;
  this.isViewOnly = viewOnly;
  
  const isStore = request.request_type === 'STORE';
  const name = isStore ? request.store_name : request.supplier_name;
  const type = isStore ? request.store_type : request.supplier_type;
  
  // Populate form data from the selected request
  this.formData = {
    // Basic Info
    storeName: name || '',
    displayName: isStore ? request.store_name : request.business_name || name || '',
    businessType: type || (isStore ? 'Retail Store' : 'Supplier'),
    storeCode: request.request_number || '',
    description: request.justification ,
    
    // Contact Details
    ownerName: request.contact_person || '',
    ownerEmail: request.email || '',
    ownerMobile: request.contact_number || '',
    alternateMobile: '',
    username: request.email ? request.email.split('@')[0] : '',
    
    // Address Details
    addressLine1: request.address_line1 || '',
    addressLine2: request.address_line2 || '',
    area: request.city || '',
    landmark: '',
    city: request.city || '',
    district: request.city || '',
    state: request.state || '',
    country: request.country || 'India',
    pincode: request.pincode || '',
    latitude: request.latitude || 0,
    longitude: request.longitude || 0,
    
    // Operational Details (Store)
    deliveryRadius: 5,
    openingTime: request.operating_hours ? request.operating_hours.split(' - ')[0] : '09:00 AM',
    closingTime: request.operating_hours ? request.operating_hours.split(' - ')[1] : '09:00 PM',
    weeklyOff: 'none',
    is24x7: false,
    expectedOpeningDate: request.expected_opening_date || '',
    operatingHours: request.operating_hours || '',
    
    // Delivery & Payment (Store)
    deliveryAvailable: true,
    pickupAvailable: true,
    minimumOrder: 0,
    deliveryCharge: 0,
    freeDeliveryAbove: 0,
    gstEnabled: true,
    paymentMethods: ['cash', 'upi'],
    bankAccount: '',
    
    // Marketplace Settings (Store)
    visibleToCustomers: true,
    acceptOnlineOrders: true,
    autoAcceptOrders: true,
    returnPolicy: '',
    
    // Supplier Specific Fields
    gstNumber: request.gst_number || '',
    panNumber: request.pan_number || '',
    taxRegistrationType: '',
    businessName: request.business_name || '',
    bankName: request.bank_name || '',
    branchName: '',
    accountNumber: request.account_number || '',
    ifscCode: request.ifsc_code || '',
    accountHolderName: request.contact_person || '',
    paymentTerms: request.payment_terms || '',
    currency: 'INR',
    creditLimit: request.credit_limit || 0,
    creditDays: request.credit_days || 0,
    leadTime: request.lead_time || 0,
    minimumOrderValue: request.minimum_order_value || 0,
    minimumOrderQuantity: request.minimum_order_quantity || 0,
    estimatedMonthlySpend: request.estimated_monthly_spend || 0,
    expectedProducts: request.expected_products || '',
    businessJustification: request.justification || '',
    
    // Agreement
    agreeTerms: false
  };
  
  // Extract operating hours if present
  if (request.operating_hours && request.operating_hours.includes(' - ')) {
    const parts = request.operating_hours.split(' - ');
    if (parts.length === 2) {
      this.formData.openingTime = parts[0].trim();
      this.formData.closingTime = parts[1].trim();
    }
  }
  
  const typeLabel = isStore ? 'Store' : 'Supplier';
  this.snackBar.open(`Opening ${viewOnly ? 'view mode for' : 'onboarding for'} ${name}`, 'Close', { duration: 2000 });
  this.cdr.detectChanges();
}

  closeFormView(): void {
    this.showFormView = false;
    this.selectedRequest = null;
    this.isViewOnly = false;
    this.formData = {};
    this.cdr.detectChanges();
  }

  // ============================================
  // SUBMIT ONBOARDING
  // ============================================
  
  submitOnboarding(): void {
    if (this.isViewOnly) {
      return;
    }
    
    // Validate required fields
    if (!this.formData.storeName || !this.formData.ownerName || !this.formData.ownerMobile || 
        !this.formData.addressLine1 || !this.formData.city || !this.formData.state || !this.formData.pincode) {
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }
    
    this.isSubmitting = true;
    this.cdr.detectChanges();
    
    const currentUser = this.authService.currentUser();
    
    if (this.selectedRequest?.request_type === 'STORE') {
      this.submitStoreOnboarding(currentUser);
    } else if (this.selectedRequest?.request_type === 'SUPPLIER') {
      this.submitSupplierOnboarding(currentUser);
    }
  }

  submitStoreOnboarding(currentUser: any): void {
    const payload: any = {
      store_name: this.formData.storeName,
      display_name: this.formData.displayName || this.formData.storeName,
      store_type: this.formData.businessType,
      description: this.formData.description,
      contact_person: this.formData.ownerName,
      owner_email: this.formData.ownerEmail,
      contact_number: this.formData.ownerMobile,
      alternate_mobile: this.formData.alternateMobile || '',
      username: this.formData.username || this.formData.ownerEmail?.split('@')[0] || '',
      address_line1: this.formData.addressLine1,
      address_line2: this.formData.addressLine2 || '',
      area: this.formData.area || this.formData.city,
      landmark: this.formData.landmark || '',
      city: this.formData.city,
      district: this.formData.district || this.formData.city,
      state: this.formData.state,
      country: this.formData.country || 'India',
      pincode: this.formData.pincode,
      latitude: this.formData.latitude || 0,
      longitude: this.formData.longitude || 0,
      delivery_radius: this.formData.deliveryRadius || 5,
      opening_time: this.formData.openingTime,
      closing_time: this.formData.closingTime,
      weekly_off: this.formData.weeklyOff || 'none',
      is_24x7: this.formData.is24x7 || false,
      delivery_available: this.formData.deliveryAvailable !== undefined ? this.formData.deliveryAvailable : true,
      pickup_available: this.formData.pickupAvailable !== undefined ? this.formData.pickupAvailable : true,
      minimum_order: this.formData.minimumOrder || 0,
      delivery_charge: this.formData.deliveryCharge || 0,
      free_delivery_above: this.formData.freeDeliveryAbove || 0,
      gst_enabled: this.formData.gstEnabled !== undefined ? this.formData.gstEnabled : true,
      payment_methods: this.formData.paymentMethods || ['cash', 'upi'],
      bank_account: this.formData.bankAccount || '',
      expected_opening_date: this.formData.expectedOpeningDate || new Date().toISOString().split('T')[0],
      visible_to_customers: this.formData.visibleToCustomers !== undefined ? this.formData.visibleToCustomers : true,
      accept_online_orders: this.formData.acceptOnlineOrders !== undefined ? this.formData.acceptOnlineOrders : true,
      auto_accept_orders: this.formData.autoAcceptOrders !== undefined ? this.formData.autoAcceptOrders : true,
      return_policy: this.formData.returnPolicy || '',
      request_id: this.selectedRequest?.request_id,
      request_number: this.selectedRequest?.request_number,
      warehouse_id: this.selectedRequest?.warehouse_id,
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString(),
      is_active: true,
      is_deleted: false
    };

    this.storeService.createStore(payload).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        if (res.status) {
          this.updateRequestStatus('Completed', 7, 100);
          this.snackBar.open('✅ Store onboarding completed successfully!', 'Close', {
            duration: 5000,
            panelClass: ['success-snackbar']
          });
          this.closeFormView();
        } else {
          this.snackBar.open(res.message || 'Failed to complete onboarding', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error completing onboarding:', error);
        this.snackBar.open('Error completing onboarding. Please try again.', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.cdr.detectChanges();
      }
    });
  }

  submitSupplierOnboarding(currentUser: any): void {
    const payload: any = {
      supplier_name: this.formData.storeName,
      supplier_type: this.formData.businessType || 'Supplier',
      business_name: this.formData.displayName || this.formData.storeName,
      description: this.formData.description || '',
      contact_person: this.formData.ownerName,
      contact_number: this.formData.ownerMobile,
      alternate_contact_number: this.formData.alternateMobile || '',
      email: this.formData.ownerEmail || '',
      website: '',
      address_line1: this.formData.addressLine1,
      address_line2: this.formData.addressLine2 || '',
      area: this.formData.area || this.formData.city,
      landmark: this.formData.landmark || '',
      city: this.formData.city,
      district: this.formData.district || this.formData.city,
      state: this.formData.state,
      country: this.formData.country || 'India',
      pincode: this.formData.pincode,
      gst_number: this.formData.gstNumber || '',
      pan_number: this.formData.panNumber || '',
      tax_registration_type: '',
      bank_name: this.formData.bankName || '',
      account_number: this.formData.accountNumber || '',
      ifsc_code: this.formData.ifscCode || '',
      account_holder_name: this.formData.ownerName || '',
      branch_name: '',
      payment_terms: this.formData.paymentTerms || '',
      credit_limit: this.formData.creditLimit || 0,
      credit_days: this.formData.creditDays || 0,
      currency: 'INR',
      lead_time: this.formData.leadTime || 0,
      minimum_order_value: this.formData.minimumOrderValue || 0,
      minimum_order_quantity: this.formData.minimumOrderQuantity || 0,
      expected_products: this.formData.expectedProducts || '',
      estimated_monthly_spend: this.formData.estimatedMonthlySpend || 0,
      business_justification: this.formData.description || this.formData.expectedProducts || '',
      remarks: '',
      supplier_request_id: this.selectedRequest?.request_id,
      request_number: this.selectedRequest?.request_number,
      warehouse_id: this.selectedRequest?.warehouse_id,
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString(),
      is_active: true,
      is_deleted: false
    };

    this.warehouseService.createSupplier(payload).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        if (res.status) {
          this.updateRequestStatus('Completed', 7, 100);
          this.snackBar.open('✅ Supplier onboarding completed successfully!', 'Close', {
            duration: 5000,
            panelClass: ['success-snackbar']
          });
          this.closeFormView();
        } else {
          this.snackBar.open(res.message || 'Failed to complete onboarding', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error completing supplier onboarding:', error);
        this.snackBar.open('Error completing onboarding. Please try again.', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.cdr.detectChanges();
      }
    });
  }

  updateRequestStatus(status: string, requestStatus: number, progress: number): void {
    if (this.selectedRequest) {
      this.selectedRequest.status = status;
      this.selectedRequest.request_status = requestStatus;
      this.selectedRequest.progress = progress;
      this.updateStats();
      this.applyFilters();
    }
  }

  // ============================================
  // HELPER METHODS
  // ============================================
  
  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'Draft': '#94a3b8',
      'Submitted': '#f59e0b',
      'Under Review': '#3b82f6',
      'Need More Information': '#8b5cf6',
      'Approved': '#22c55e',
      'In Progress': '#06b6d4',
      'Completed': '#16a34a',
      'Rejected': '#ef4444',
      'Cancelled': '#64748b',
      'Pending Onboarding': '#f59e0b'
    };
    return colors[status] || '#94a3b8';
  }

  getStatusBadgeClass(status: string): string {
    const classes: { [key: string]: string } = {
      'Draft': 'status-draft',
      'Submitted': 'status-pending',
      'Under Review': 'status-progress',
      'Need More Information': 'status-info-needed',
      'Approved': 'status-approved',
      'In Progress': 'status-progress',
      'Completed': 'status-completed',
      'Rejected': 'status-rejected',
      'Cancelled': 'status-cancelled',
      'Pending Onboarding': 'status-pending'
    };
    return classes[status] || 'status-draft';
  }

  getStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'Draft': 'edit',
      'Submitted': 'send',
      'Under Review': 'hourglass_top',
      'Need More Information': 'info',
      'Approved': 'check_circle',
      'In Progress': 'build',
      'Completed': 'done_all',
      'Rejected': 'cancel',
      'Cancelled': 'block',
      'Pending Onboarding': 'hourglass_empty'
    };
    return icons[status] || 'pending';
  }

  getRequestTypeIcon(type: string): string {
    return type === 'STORE' ? 'storefront' : 'local_shipping';
  }

  getRequestTypeLabel(type: string): string {
    return type === 'STORE' ? 'Store' : 'Supplier';
  }

  getRequestName(request: OnboardingRequest): string {
    if (request.request_type === 'STORE') {
      return request.store_name || 'New Store';
    } else {
      return request.supplier_name || 'New Supplier';
    }
  }

  getRequestType(request: OnboardingRequest): string {
    if (request.request_type === 'STORE') {
      return request.store_type || 'Retail Store';
    } else {
      return request.supplier_type || 'Supplier';
    }
  }

  getProgressColor(progress: number): string {
    if (progress < 30) return '#ef4444';
    if (progress < 70) return '#f59e0b';
    return '#22c55e';
  }

  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  // ============================================
  // PAGINATION
  // ============================================
  
  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  // ============================================
  // NAVIGATION
  // ============================================
  
  goToDashboard(): void {
    this.router.navigate(['/home']);
  }
}