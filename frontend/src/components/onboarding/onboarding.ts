import { Component, OnInit, ChangeDetectorRef, signal, WritableSignal } from '@angular/core';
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
  request_type: 'STORE' | 'WAREHOUSE';
  store_name?: string | null;
  warehouse_name?: string | null;
  store_type?: string | null;
  warehouse_type?: string | null;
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
    total: 0
  };

  // Form Data
  formData: any = {};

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
    
    // Get store requests from API
    this.onboardService.onboardingRequest().subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          this.onboardingRequests = this.mapApiResponseToRequests(res.data);
          this.updateStats();
          this.applyFilters();
          this.isLoading = false;
          // Force change detection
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
        // Load mock data for demo
        this.loadMockData();
        this.cdr.detectChanges();
      }
    });
  }

  mapApiResponseToRequests(data: any[]): OnboardingRequest[] {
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

    return data.map((item: any) => ({
      request_id: item.request_id,
      request_number: item.request_number,
      request_type: 'STORE',
      store_name: item.store_name || null,
      store_type: item.store_type || null,
      warehouse_id: item.warehouse_id || null,
      status: statusMap[item.request_status] || 'Submitted',
      request_status: item.request_status,
      requested_by: item.requested_by,
      requested_date: item.created_date,
      expected_opening_date: item.expected_opening_date || null,
      progress: progressMap[item.request_status] || 0,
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
  }

  loadMockData(): void {
    // Mock data for demo - using undefined instead of null
    this.onboardingRequests = [
      {
        request_id: 21,
        request_number: 'SOR-000021',
        request_type: 'STORE',
        store_name: 'ABC Retail Store',
        store_type: 'Retail Store',
        warehouse_id: 8,
        status: 'Pending Onboarding',
        request_status: 2,
        requested_by: 4,
        requested_date: '2026-08-04T10:30:00',
        expected_opening_date: '2026-08-15',
        progress: 0,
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
        admin_remarks: undefined,
        created_by: 4,
        created_date: '2026-08-04T10:30:00'
      },
      {
        request_id: 23,
        request_number: 'SOR-000023',
        request_type: 'STORE',
        store_name: 'Sree Vinayaka Medical Agency',
        store_type: 'Retail Store',
        warehouse_id: 8,
        status: 'In Progress',
        request_status: 6,
        requested_by: 4,
        requested_date: '2026-08-04T14:53:00',
        expected_opening_date: '2026-08-12',
        progress: 62,
        contact_person: 'Neralla Harish',
        contact_number: '9988776655',
        email: 'nerellaharish1483@gmail.com',
        address_line1: '8/646, Giddangi Street',
        address_line2: 'Proddatur',
        city: 'Proddatur',
        state: 'Andhra Pradesh',
        country: 'India',
        pincode: '516360',
        latitude: undefined,
        longitude: undefined,
        operating_hours: undefined,
        justification: 'Expanding Medical Agency',
        admin_remarks: undefined,
        created_by: 4,
        created_date: '2026-08-04T14:53:00'
      },
      {
        request_id: 25,
        request_number: 'SOR-000025',
        request_type: 'STORE',
        store_name: 'Sai Baba Wholesale Store',
        store_type: 'Wholesale Store',
        warehouse_id: 8,
        status: 'Completed',
        request_status: 7,
        requested_by: 4,
        requested_date: '2026-07-28T21:29:00',
        expected_opening_date: '2026-08-05',
        progress: 100,
        contact_person: 'Neralla Harish',
        contact_number: '9988776655',
        email: 'nerellaharish1483@gmail.com',
        address_line1: '8/646, Giddangi Street',
        address_line2: undefined,
        city: 'Proddatur',
        state: 'Andhra Pradesh',
        country: 'India',
        pincode: '516360',
        latitude: undefined,
        longitude: undefined,
        operating_hours: undefined,
        justification: 'Whole store expansion',
        admin_remarks: undefined,
        created_by: 4,
        created_date: '2026-07-28T21:29:00'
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
    this.cdr.detectChanges();
  }

  // ============================================
  // FILTERS
  // ============================================
  
  applyFilters(): void {
    let filtered = [...this.onboardingRequests];
    
    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(r => 
        r.request_number.toLowerCase().includes(term) ||
        (r.store_name && r.store_name.toLowerCase().includes(term)) ||
        r.contact_person.toLowerCase().includes(term) ||
        r.city.toLowerCase().includes(term)
      );
    }
    
    // Type filter
    if (this.filterType !== 'all') {
      filtered = filtered.filter(r => r.request_type === this.filterType);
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
  // ACTIONS
  // ============================================
  
  openOnboardingForm(request: OnboardingRequest, viewOnly: boolean = false): void {
    this.selectedRequest = request;
    this.showFormView = true;
    this.isViewOnly = viewOnly;
    
    // Populate form data from the selected request
    this.formData = {
      storeName: request.store_name || '',
      displayName: request.store_name || '',
      businessType: request.store_type || 'Retail Store',
      storeCode: request.request_number || '',
      description: request.justification || '',
      ownerName: request.contact_person || '',
      ownerEmail: request.email || '',
      ownerMobile: request.contact_number || '',
      alternateMobile: '',
      username: request.email ? request.email.split('@')[0] : '',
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
      deliveryRadius: 5,
      openingTime: request.operating_hours ? request.operating_hours.split(' - ')[0] : '09:00 AM',
      closingTime: request.operating_hours ? request.operating_hours.split(' - ')[1] : '09:00 PM',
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
      expectedOpeningDate: request.expected_opening_date || '',
      visibleToCustomers: true,
      acceptOnlineOrders: true,
      autoAcceptOrders: true,
      returnPolicy: '',
      agreeTerms: false
    };
    
    // Extract operating hours
    if (request.operating_hours && request.operating_hours.includes(' - ')) {
      const parts = request.operating_hours.split(' - ');
      if (parts.length === 2) {
        this.formData.openingTime = parts[0].trim();
        this.formData.closingTime = parts[1].trim();
      }
    }
    
    this.snackBar.open(`Opening onboarding for ${request.store_name}`, 'Close', { duration: 2000 });
    this.cdr.detectChanges();
  }

  closeFormView(): void {
    this.showFormView = false;
    this.selectedRequest = null;
    this.isViewOnly = false;
    this.formData = {};
    this.cdr.detectChanges();
  }

  submitOnboarding(): void {
    if (this.isViewOnly) {
      return;
    }
    
    this.isSubmitting = true;
    this.cdr.detectChanges();
    
    const currentUser = this.authService.currentUser();
    
    // Prepare payload
    const payload: any = {
      store_name: this.formData.storeName,
      display_name: this.formData.displayName,
      store_type: this.formData.businessType,
      description: this.formData.description,
      contact_person: this.formData.ownerName,
      owner_email: this.formData.ownerEmail,
      contact_number: this.formData.ownerMobile,
      alternate_mobile: this.formData.alternateMobile,
      username: this.formData.username,
      address_line1: this.formData.addressLine1,
      address_line2: this.formData.addressLine2,
      area: this.formData.area,
      landmark: this.formData.landmark,
      city: this.formData.city,
      district: this.formData.district,
      state: this.formData.state,
      country: this.formData.country,
      pincode: this.formData.pincode,
      latitude: 0,
      longitude: 0,
      delivery_radius: this.formData.deliveryRadius,
      opening_time: this.formData.openingTime,
      closing_time: this.formData.closingTime,
      weekly_off: this.formData.weeklyOff,
      is_24x7: this.formData.is24x7,
      delivery_available: this.formData.deliveryAvailable,
      pickup_available: this.formData.pickupAvailable,
      minimum_order: this.formData.minimumOrder,
      delivery_charge: this.formData.deliveryCharge,
      free_delivery_above: this.formData.freeDeliveryAbove,
      gst_enabled: this.formData.gstEnabled,
      payment_methods: this.formData.paymentMethods,
      bank_account: this.formData.bankAccount,
      expected_opening_date: this.formData.expectedOpeningDate,
      visible_to_customers: this.formData.visibleToCustomers,
      accept_online_orders: this.formData.acceptOnlineOrders,
      auto_accept_orders: this.formData.autoAcceptOrders,
      return_policy: this.formData.returnPolicy,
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

    // Call API to create store
    this.storeService.createStore(payload).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        if (res.status) {
          // Update the request status
          if (this.selectedRequest) {
            this.selectedRequest.status = 'Completed';
            this.selectedRequest.request_status = 7;
            this.selectedRequest.progress = 100;
          }
          this.updateStats();
          this.applyFilters();
          this.closeFormView();
          this.snackBar.open('✅ Store onboarding completed successfully!', 'Close', {
            duration: 5000,
            panelClass: ['success-snackbar']
          });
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

  // ============================================
  // STATUS HELPERS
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
    return type === 'STORE' ? 'storefront' : 'warehouse';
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