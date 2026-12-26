import {
  Component, OnInit, AfterViewInit, OnDestroy,
  ViewChild, ElementRef, NgZone, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormsModule,
  FormBuilder, FormGroup, Validators
} from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Store } from '../../interfaces/stores/store';
import { StoreService } from '../../services/stores/store_service';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { WarehouseService } from '../../services/warehouses/warehouses';

declare const google: any;

interface MasterItem {
  master_id: number;
  master_name: string;
  master_code?: string;
  master_description?: string;
  is_active?: boolean;
}

interface StoreWarehouseOption {
  warehouse_id: number;
  warehouse_name: string;
  warehouse_code?: string;
}

interface StoreManagerOption {
  userid: number;
  firstname?: string;
  lastname?: string;
  username?: string;
}
interface StoreLandingItem {
  key: string;
  source: 'store' | 'request';
  store?: Store;
  store_name: string;
  display_name?: string;
  store_code?: string;
  store_type?: string;
  owner_name?: string;
  owner_mobile?: string;
  contact_person?: string;
  contact_number?: string;
  city?: string;
  status: string;
  delivery_available?: boolean;
}

@Component({
  selector: 'app-stores',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, HttpClientModule],
  templateUrl: './stores.html',
  styleUrl: './stores.css',
})
export class Stores implements OnInit, AfterViewInit, OnDestroy {

  // ============ STATE ============
  stores: Store[] = [];
  storeRequests: any[] = [];
  storeRows: StoreLandingItem[] = [];
  filteredStores: StoreLandingItem[] = [];
  searchTerm = '';
  statusFilterOptions = ['Active', 'Submitted', 'Rejected'];
  statusFilters: string[] = ['Active'];
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  viewMode: 'list' | 'create' | 'edit' | 'view' = 'list';
  selectedStore: Store | null = null;
  activeTab = 1;

  deleteTarget: Store | null = null;

  storeForm!: FormGroup;
  submitted = false;

  // maps
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('mapSearch') mapSearch?: ElementRef<HTMLInputElement>;
  map: any = null;
  marker: any = null;
  geocoder: any = null;
  mapsReady = false;

  // ============ DROPDOWNS (from API) ============
  storeTypes: MasterItem[] = [];
  businessTypes: MasterItem[] = [];
  paymentOptions: MasterItem[] = [];
  warehouses: StoreWarehouseOption[] = [];
  storeManagers: StoreManagerOption[] = [];

  weeklyOffOptions: string[] = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday'
  ];

  // metrics
  totalStores = 0;
  activeStores = 0;
  onlineStores = 0;
  deliveryStores = 0;
  statusStats: { [key: string]: number } = {};

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private zone: NgZone,
    private cdr: ChangeDetectorRef,
    private storeService: StoreService,
    private warehouseService: WarehouseService,
    private authService: GetLoginFromTokenService
  ) {}

  // ============ LIFECYCLE ============
  ngOnInit(): void {
    this.statusFilters = ['Active'];
    this.initForm();
    this.getStoreTypes();
    this.getBusinessTypes();
    this.getPaymentOptions();
    this.loadStoreFormOptions();
    this.loadStores();
  }

  ngAfterViewInit(): void {
    this.waitForGoogleMaps();
  }

  ngOnDestroy(): void {
    this.map = null;
    this.marker = null;
  }

  // ============ DROPDOWN LOADERS ============
  getStoreTypes(): void {
    this.storeService.getstoretypes().subscribe({
      next: (res) => {
        this.storeTypes = this.normalizeMaster(res);
        this.cdr.markForCheck();
      },
      error: (err) => console.error('getst error', err)
    });
  }

  get businessTypeName(): string {
    const id = this.storeForm.get('business_type')?.value;
    return this.businessTypes.find(item => item.master_id === id)?.master_name ?? 'N/A';
  }

  getBusinessTypes(): void {
    this.storeService.getbusinesstypes().subscribe({
      next: (res) => {
        const items = Array.isArray(res) ? res : res && 'data' in res ? res.data : [];
        this.businessTypes = Array.isArray(items)
          ? items.filter(item => Number.isInteger(item?.master_id))
          : [];
        this.cdr.markForCheck();
      },
      error: (err) => console.error('getbt error', err)
    });
  }

  getPaymentOptions(): void {
    this.storeService.getpaymentoptions().subscribe({
      next: (res) => {
        this.paymentOptions = this.normalizeMaster(res);
        this.cdr.markForCheck();
      },
      error: (err) => console.error('getpo error', err)
    });
  }

  private normalizeMaster(res: any): MasterItem[] {
    const raw = Array.isArray(res) ? res : (res?.data ?? []);

    return raw.map((item: any, idx: number) => {
      if (typeof item === 'string') {
        return {
          master_id: idx + 1,
          master_name: item
        };
      }
      return {
        master_id: item.master_id ?? item.id ?? idx + 1,
        master_name: item.master_name ?? item.name ?? item.label ?? '',
        master_code: item.master_code,
        master_description: item.master_description,
        is_active: item.is_active
      };
    });
  }

  private loadStoreFormOptions(): void {
    const userId = this.authService.currentUser()?.userid;
    if (!userId) return;

    this.warehouseService.getWarehouseDetails(userId).subscribe({
      next: (res: any) => {
        this.warehouses = res?.status && Array.isArray(res.data)
          ? res.data.filter((warehouse: StoreWarehouseOption & { is_active?: boolean }) => warehouse.is_active !== false)
          : [];
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Load store warehouses error', err);
        this.warehouses = [];
        this.cdr.markForCheck();
      }
    });

    this.warehouseService.getallstoremanagers().subscribe({
      next: (res: any) => {
        this.storeManagers = res?.status && Array.isArray(res.data) ? res.data : [];
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Load store managers error', err);
        this.storeManagers = [];
        this.cdr.markForCheck();
      }
    });
  }
  // ============ FORM INIT ============
  initForm(): void {
    this.storeForm = this.fb.group({
      store_name: ['', Validators.required],
      display_name: [''],
      store_code: [''],
      store_type: ['', Validators.required],
      business_type: [null],
      description: [''],
      warehouse_id: [null, Validators.required],
      store_manager_id: [null],
      owner_name: ['', Validators.required],
      owner_email: ['', [Validators.email]],
      owner_mobile: ['', [Validators.pattern(/^\d{10}$/)]],
      alternate_mobile: [''],
      username: [''],
      contact_person: [''],
      contact_number: [''],
      email: ['', [Validators.email]],
      address_line1: ['', Validators.required],
      address_line2: [''],
      area: [''],
      landmark: [''],
      city: ['', Validators.required],
      district: [''],
      state: ['', Validators.required],
      country: ['India'],
      pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
      latitude: [null],
      longitude: [null],
      delivery_radius: [null],
      delivery_available: [false],
      pickup_available: [false],
      minimum_order: [null],
      delivery_charge: [null],
      free_delivery_above: [null],
      opening_date: [''],
      opening_time: [''],
      closing_time: [''],
      operating_hours: [''],
      weekly_off: [''],
      is_24x7: [false],
      gst_enabled: [false],
      payment_methods: [[]],
      bank_account: [''],
      visible_to_customers: [true],
      accept_online_orders: [true],
      auto_accept_orders: [false],
      return_policy: [''],
      is_active: [true]
    });
  }

  get f() { return this.storeForm.controls; }

  // ============ LOAD STORES ============
  loadStores(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const userId = this.authService.currentUser()?.userid;
    if (!userId) {
      this.errorMessage = 'Please log in again to load stores.';
      this.isLoading = false;
      return;
    }

    this.storeService.getStoreDetails(userId).subscribe({
      next: (res: any) => {
        if (res?.status) {
          this.stores = res.data || [];
          this.loadStoreRequests(userId);
        } else {
          this.errorMessage = res?.message || 'Failed to load stores.';
          this.isLoading = false;
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Load stores error', err);
        this.errorMessage = 'Failed to load stores.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private loadStoreRequests(userId: number): void {
    this.storeService.storerequest(userId).subscribe({
      next: (res: any) => {
        this.storeRequests = res?.status ? (res.data || []) : [];
        this.finishLoadingStoreRows();
      },
      error: (err: any) => {
        console.error('Load store requests error', err);
        this.storeRequests = [];
        this.finishLoadingStoreRows();
      }
    });
  }

  private finishLoadingStoreRows(): void {
    const storeRows: StoreLandingItem[] = this.stores.map(store => ({
      key: `store-${store.store_id}`,
      source: 'store',
      store,
      store_name: store.store_name,
      display_name: store.display_name,
      store_code: store.store_code,
      store_type: store.store_type,
      owner_name: store.owner_name?.trim(),
      owner_mobile: store.owner_mobile?.trim(),
      contact_person: store.contact_person?.trim(),
      contact_number: store.contact_number?.trim(),
      city: store.city,
      status: store.is_active ? 'Active' : 'Inactive',
      delivery_available: store.delivery_available
    }));
    const requestRows: StoreLandingItem[] = this.storeRequests
      .filter(request => !['7', '9', 'completed', 'cancelled'].includes(String(request.request_status ?? '').trim().toLowerCase()))
      .map(request => ({
      key: `request-${request.request_id}`,
      source: 'request',
      store_name: request.store_name || 'Store request',
      store_code: request.request_number,
      store_type: request.store_type,
      owner_name: request.contact_person,
      owner_mobile: request.contact_number,
      contact_person: request.contact_person,
      contact_number: request.contact_number,
      city: request.city,
      status: this.getRequestLandingStatus(request.request_status)
      }));

    this.storeRows = [...storeRows, ...requestRows];
    this.computeMetrics();
    this.applyFilter();
    this.isLoading = false;
    this.cdr.markForCheck();
  }

  private getRequestLandingStatus(status: unknown): string {
    const normalized = String(status ?? '').trim().toLowerCase();
    if (normalized === '8' || normalized === 'rejected') return 'Rejected';
    if (normalized === '5' || normalized === 'approved') return 'Pending at Onboarding';
    if (normalized === '6' || normalized === 'in progress') return 'In Progress';
    if (normalized === '7' || normalized === 'completed') return 'Completed';
    if (normalized === '3' || normalized === 'under review') return 'Under Review';
    if (normalized === '4' || normalized === 'need more information') return 'Need More Information';
    return 'Submitted';
  }

  computeMetrics(): void {
    this.totalStores = this.stores.length;
    this.activeStores = this.stores.filter(s => s.is_active).length;
    this.onlineStores = this.stores.filter(s => s.accept_online_orders).length;
    this.deliveryStores = this.stores.filter(s => s.delivery_available).length;

    const stats: { [key: string]: number } = {};
    this.stores.forEach(s => {
      const key = s.store_type || 'Other';
      stats[key] = (stats[key] || 0) + 1;
    });
    this.statusStats = stats;
  }

  applyFilter(): void {
    const q = this.searchTerm.trim().toLowerCase();
    this.filteredStores = this.storeRows.filter(row => {
      const matchesStatus = this.statusFilters.length === 0 || this.statusFilters.includes(row.status);
      const searchable = [row.store_name, row.store_code, row.store_type, row.owner_name, row.contact_person, row.city]
        .filter(Boolean).join(' ').toLowerCase();
      return matchesStatus && (!q || searchable.includes(q));
    });
  }

  toggleStatusFilter(status: string): void {
    this.statusFilters = this.statusFilters.includes(status)
      ? this.statusFilters.filter(selected => selected !== status)
      : [...this.statusFilters, status];
    this.applyFilter();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.statusFilters = ['Active'];
    this.applyFilter();
  }

  // ============ CRUD ============
  createStore(): void {
    this.viewMode = 'create';
    this.setOwnerEmailRequired(true);
    this.errorMessage = '';
    this.selectedStore = null;
    this.activeTab = 1;
    this.submitted = false;
    this.storeForm.reset({
      country: 'India',
      warehouse_id: this.authService.currentUser()?.warehouse_id ?? null,
      visible_to_customers: true,
      accept_online_orders: true,
      is_active: true,
      delivery_available: false,
      pickup_available: false,
      is_24x7: false,
      gst_enabled: false,
      auto_accept_orders: false,
      payment_methods: []
    });
    setTimeout(() => this.initMap(), 150);
  }

  editStore(store: Store): void {
    this.viewMode = 'edit';
    this.setOwnerEmailRequired(false);
    this.selectedStore = store;
    this.activeTab = 1;
    this.submitted = false;

    const paymentArr = (store.payment_methods || '')
      .split(',').map((p: string) => p.trim()).filter(Boolean);

    this.storeForm.patchValue({
      ...store,
      payment_methods: paymentArr,
      // ensure booleans are actual booleans
      delivery_available: !!store.delivery_available,
      pickup_available: !!store.pickup_available,
      is_24x7: !!store.is_24x7,
      gst_enabled: !!store.gst_enabled,
      auto_accept_orders: !!store.auto_accept_orders,
      visible_to_customers: !!store.visible_to_customers,
      accept_online_orders: !!store.accept_online_orders,
      is_active: !!store.is_active
    });

    setTimeout(() => {
      this.initMap();
      if (store.latitude && store.longitude) {
        const pos = { lat: Number(store.latitude), lng: Number(store.longitude) };
        this.setMarker(pos);
        this.map?.setCenter(pos);
        this.map?.setZoom(15);
      }
    }, 150);
  }

  viewStore(store: Store): void {
    this.viewMode = 'view';
    this.selectedStore = store;
    this.activeTab = 1;
    this.submitted = false;

    const paymentArr = (store.payment_methods || '')
      .split(',').map((p: string) => p.trim()).filter(Boolean);

    this.storeForm.patchValue({
      ...store,
      payment_methods: paymentArr,
      delivery_available: !!store.delivery_available,
      pickup_available: !!store.pickup_available,
      is_24x7: !!store.is_24x7,
      gst_enabled: !!store.gst_enabled,
      auto_accept_orders: !!store.auto_accept_orders,
      visible_to_customers: !!store.visible_to_customers,
      accept_online_orders: !!store.accept_online_orders,
      is_active: !!store.is_active
    });

    setTimeout(() => {
      this.initMap();
      if (store.latitude && store.longitude) {
        const pos = { lat: Number(store.latitude), lng: Number(store.longitude) };
        this.setMarker(pos);
        this.map?.setCenter(pos);
        this.map?.setZoom(15);
      }
    }, 150);
  }

  deleteStore(store: Store): void {
    this.deleteTarget = store;
  }

  cancelDelete(): void {
    this.deleteTarget = null;
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.store_id) return;
    const id = this.deleteTarget.store_id;

    const userId = this.authService.currentUser()?.userid ?? null;

    this.storeService.deletestore(id, userId).subscribe({
      next: (res: any) => {
        this.deleteTarget = null;
        if (res?.status === false) {
          this.errorMessage = res?.message || 'Failed to delete store.';
        } else {
          this.showSuccess('Store deleted successfully.');
          this.loadStores();
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = this.formatError(err, 'Failed to delete store.');
        this.deleteTarget = null;
        this.cdr.markForCheck();
      }
    });
  }

  saveStore(): void {
    this.submitted = true;
    this.successMessage = '';
    this.errorMessage = '';

    if (this.storeForm.invalid) {
      this.storeForm.markAllAsTouched();
      this.showInvalidFields();
      return;
    }

    this.isLoading = true;
    const raw = this.storeForm.value;
    const userId = this.authService.currentUser()?.userid ?? null;
    const nowIso = new Date().toISOString();

    if (!userId) {
      this.errorMessage = 'Please log in again before submitting this store request.';
      this.isLoading = false;
      return;
    }

    // payment_methods must be list of strings
    const paymentMethodsArray: string[] = Array.isArray(raw.payment_methods)
      ? raw.payment_methods
      : typeof raw.payment_methods === 'string' && raw.payment_methods
        ? raw.payment_methods.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [];

    const payload: any = {
      store_name: raw.store_name,
      display_name: raw.display_name,
      store_code: raw.store_code,
      store_type: raw.store_type,
      business_type: raw.business_type,
      description: raw.description,
      warehouse_id: raw.warehouse_id,
      store_manager_id: raw.store_manager_id,
      owner_name: raw.owner_name,
      owner_email: raw.owner_email,
      owner_mobile: raw.owner_mobile,
      alternate_mobile: raw.alternate_mobile,
      username: raw.username,
      contact_person: raw.contact_person ?? '',
      contact_number: raw.contact_number ?? '',
      email: raw.email,
      address_line1: raw.address_line1,
      address_line2: raw.address_line2,
      area: raw.area,
      landmark: raw.landmark,
      city: raw.city,
      district: raw.district,
      state: raw.state,
      country: raw.country || 'India',
      pincode: raw.pincode,
      latitude: raw.latitude,
      longitude: raw.longitude,

      // booleans: force true/false (never null)
      delivery_available: raw.delivery_available === true,
      pickup_available: raw.pickup_available === true,
      is_24x7: raw.is_24x7 === true,
      gst_enabled: raw.gst_enabled === true,
      auto_accept_orders: raw.auto_accept_orders === true,
      visible_to_customers: raw.visible_to_customers === true,
      accept_online_orders: raw.accept_online_orders === true,
      is_active: raw.is_active === true,
      is_deleted: false,

      delivery_radius: raw.delivery_radius,
      minimum_order: raw.minimum_order,
      delivery_charge: raw.delivery_charge,
      free_delivery_above: raw.free_delivery_above,

      opening_date: raw.opening_date,
      expected_opening_date: raw.opening_date || null,
      opening_time: raw.opening_time,
      closing_time: raw.closing_time,
      operating_hours: raw.operating_hours,
      weekly_off: raw.weekly_off,

      payment_methods: paymentMethodsArray,

      bank_account: raw.bank_account,
      return_policy: raw.return_policy,

      created_by: userId,
      created_date: nowIso,
      modified_by: userId,
      modified_date: nowIso
    };

    const storeId = this.viewMode === 'edit' ? this.selectedStore?.store_id : undefined;
    const action = storeId ? 'update' : 'submit';
    const requestPayload = {
      request_number: `SOR-${Date.now()}`,
      warehouse_id: raw.warehouse_id,
      requested_by: userId,
      business_type: raw.business_type,
      store_name: raw.store_name,
      store_type: raw.store_type,
      contact_person: raw.contact_person || raw.owner_name || '',
      contact_number: raw.contact_number || raw.owner_mobile || '',
      email: raw.owner_email || raw.email || null,
      address_line1: raw.address_line1,
      address_line2: raw.address_line2 || null,
      city: raw.city,
      state: raw.state,
      country: raw.country || 'India',
      pincode: raw.pincode,
      latitude: raw.latitude == null ? null : String(raw.latitude),
      longitude: raw.longitude == null ? null : String(raw.longitude),
      expected_opening_date: raw.opening_date || null,
      operating_hours: raw.operating_hours || null,
      proposed_store_manager: raw.store_manager_id || null,
      business_justification: raw.description?.trim() || 'Store setup request submitted for approval.',
      request_status: 2,
      created_by: userId,
      created_date: nowIso
    };

    const request$ = storeId
      ? this.storeService.updateStore(storeId, payload)
      : this.storeService.submitStoreRequest(requestPayload);

    request$.subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.status === false) {
          this.errorMessage = res?.message || `Failed to ${action} store.`;
        } else {
          this.showSuccess(res?.message || (storeId ? 'Store updated successfully.' : 'Store request submitted for approval.'), storeId ? 3000 : 8000);
          this.cancelForm();
          this.loadStores();
        }
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error(err);
        this.errorMessage = this.formatError(err);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  // A new store creates the owner's login from this email; older stores may not have one.
  private setOwnerEmailRequired(required: boolean): void {
    const ctrl = this.storeForm.get('owner_email');
    ctrl?.setValidators(required ? [Validators.required, Validators.email] : [Validators.email]);
    ctrl?.updateValueAndValidity();
  }

  private showSuccess(message: string, duration = 3000): void {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = '';
      this.cdr.markForCheck();
    }, duration);
  }

  // The save button is on the last tab, so point the user to the fields that block saving.
  private showInvalidFields(): void {
    const fields: { name: string; label: string; tab: number }[] = [
      { name: 'store_name', label: 'Store Name', tab: 1 },
      { name: 'store_code', label: 'Store Code', tab: 1 },
      { name: 'store_type', label: 'Store Type', tab: 1 },
      { name: 'warehouse_id', label: 'Warehouse ID', tab: 1 },
      { name: 'owner_name', label: 'Owner Name', tab: 2 },
      { name: 'owner_email', label: 'Owner Email', tab: 2 },
      { name: 'owner_mobile', label: 'Owner Mobile', tab: 2 },
      { name: 'email', label: 'Email', tab: 2 },
      { name: 'address_line1', label: 'Address Line 1', tab: 3 },
      { name: 'city', label: 'City', tab: 3 },
      { name: 'state', label: 'State', tab: 3 },
      { name: 'pincode', label: 'Pincode', tab: 3 }
    ];
    const invalid = fields.filter(f => this.storeForm.get(f.name)?.invalid);
    if (!invalid.length) return;

    this.activeTab = invalid[0].tab;
    this.errorMessage = `Please correct: ${invalid.map(f => f.label).join(', ')}`;
  }

  private formatError(err: any, fallback = 'Failed to save store.'): string {
    const detail = err?.error?.detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d: any) => {
          const field = (d.loc || []).slice(1).join('.');
          return `${field}: ${d.msg}`;
        })
        .join(' | ');
    }
    if (typeof detail === 'string') return detail;
    return err?.error?.message || fallback;
  }

  cancelForm(): void {
    this.errorMessage = '';
    this.viewMode = 'list';
    this.selectedStore = null;
    this.activeTab = 1;
    this.submitted = false;
    this.storeForm.reset();
    this.clearMarker();
  }

  // ============ TABS / VALIDATION ============
  goToTab(n: number): void {
    this.activeTab = n;
  }

  hasFieldError(group: string, field: string): boolean {
    const path = group ? `${group}.${field}` : field;
    const ctrl = this.storeForm.get(path);
    return !!(ctrl && ctrl.invalid && (ctrl.touched || this.submitted));
  }

  getFieldError(group: string, field: string): string {
    const path = group ? `${group}.${field}` : field;
    const ctrl = this.storeForm.get(path);
    if (!ctrl || !ctrl.errors) return '';
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['email']) return 'Enter a valid email';
    if (ctrl.errors['pattern']) return 'Invalid format';
    return 'Invalid value';
  }

  // ============ HELPERS ============
  getStatusClass(active: boolean): string {
    return active ? 'status-approved' : 'status-draft';
  }

  getStatusIcon(active: boolean): string {
    return active ? 'check_circle' : 'pause_circle';
  }

  getStatusBadge(active: boolean): string {
    return active ? 'Active' : 'Inactive';
  }

  getLandingStatusClass(status: string): string {
    if (status === 'Active') return 'status-approved';
    if (status === 'Submitted' || status === 'Pending at Onboarding' || status === 'In Progress') return 'status-pending';
    if (status === 'Rejected') return 'status-rejected';
    if (status === 'Completed') return 'status-completed';
    return 'status-draft';
  }

  getLandingStatusIcon(status: string): string {
    if (status === 'Active' || status === 'Completed') return 'check_circle';
    if (status === 'Rejected') return 'cancel';
    if (status === 'Submitted' || status === 'Pending at Onboarding') return 'hourglass_top';
    if (status === 'In Progress') return 'build';
    return 'pause_circle';
  }

  viewLandingStore(row: StoreLandingItem): void {
    if (row.store) this.viewStore(row.store);
  }

  editLandingStore(row: StoreLandingItem): void {
    if (row.store) this.editStore(row.store);
  }

  deleteLandingStore(row: StoreLandingItem): void {
    if (row.store) this.deleteStore(row.store);
  }

  getStoreManagerLabel(manager: StoreManagerOption): string {
    const name = [manager.firstname, manager.lastname].filter(Boolean).join(' ').trim();
    return name || manager.username || `User #${manager.userid}`;
  }
  getTypeColor(type?: string): string {
    const map: { [k: string]: string } = {
      'Retail': '#3b82f6',
      'Wholesale': '#8b5cf6',
      'Franchise': '#f59e0b',
      'Warehouse': '#10b981',
      'Online': '#ec4899'
    };
    if (!type) return '#64748b';
    return map[type] || '#64748b';
  }

  trackById(index: number, item: StoreLandingItem): string {
    return item.key || String(index);
  }

  // ============ GOOGLE MAPS ============
  private waitForGoogleMaps(): void {
    const check = () => {
      if (typeof google !== 'undefined' && google.maps) {
        this.mapsReady = true;
        if (this.viewMode !== 'list') {
          setTimeout(() => this.initMap(), 100);
        }
      } else {
        setTimeout(check, 250);
      }
    };
    check();
  }

  initMap(): void {
    if (!this.mapsReady || !this.mapContainer?.nativeElement) return;

    if (this.map) {
      if (this.marker) {
        this.map.setCenter(this.marker.getPosition());
      }
      return;
    }

    const defaultPos = { lat: 20.5937, lng: 78.9629 };

    this.map = new google.maps.Map(this.mapContainer.nativeElement, {
      center: defaultPos,
      zoom: 5,
      mapTypeControl: false,
      streetViewControl: false
    });

    this.geocoder = new google.maps.Geocoder();

    this.map.addListener('click', (e: any) => {
      const pos = e.latLng.toJSON();
      this.setMarker(pos);
      this.reverseGeocode(pos);
    });

    if (this.mapSearch?.nativeElement) {
      const ac = new google.maps.places.Autocomplete(this.mapSearch.nativeElement);
      ac.addListener('place_changed', () => {
        const place = ac.getPlace();
        if (!place.geometry) return;
        const loc = place.geometry.location;
        const pos = { lat: loc.lat(), lng: loc.lng() };
        this.map.setCenter(pos);
        this.map.setZoom(15);
        this.setMarker(pos);
        this.zone.run(() => this.fillFromPlace(place, pos));
      });
    }
  }

  setMarker(pos: { lat: number; lng: number }): void {
    if (!this.map) return;
    if (this.marker) {
      this.marker.setPosition(pos);
    } else {
      this.marker = new google.maps.Marker({
        position: pos,
        map: this.map,
        draggable: true
      });
      this.marker.addListener('dragend', (e: any) => {
        const p = e.latLng.toJSON();
        this.reverseGeocode(p);
      });
    }
    this.zone.run(() => {
      this.storeForm.patchValue({
        latitude: pos.lat,
        longitude: pos.lng
      });
    });
  }

  clearMarker(): void {
    if (this.marker) {
      this.marker.setMap(null);
      this.marker = null;
    }
  }

  reverseGeocode(pos: { lat: number; lng: number }): void {
    if (!this.geocoder) return;
    this.geocoder.geocode({ location: pos }, (results: any, status: string) => {
      if (status === 'OK' && results && results.length) {
        const comps = results[0].address_components;
        const get = (type: string) =>
          comps.find((c: any) => c.types.includes(type))?.long_name || '';

        this.zone.run(() => {
          this.storeForm.patchValue({
            address_line1: this.storeForm.value.address_line1 || results[0].formatted_address,
            city: get('locality') || get('administrative_area_level_2'),
            district: get('administrative_area_level_2'),
            state: get('administrative_area_level_1'),
            country: get('country'),
            pincode: get('postal_code')
          });
        });
      }
    });
  }

  fillFromPlace(place: any, pos: { lat: number; lng: number }): void {
    const comps = place.address_components || [];
    const get = (type: string) =>
      comps.find((c: any) => c.types.includes(type))?.long_name || '';

    this.storeForm.patchValue({
      address_line1: place.formatted_address || this.storeForm.value.address_line1,
      city: get('locality') || get('administrative_area_level_2'),
      district: get('administrative_area_level_2'),
      state: get('administrative_area_level_1'),
      country: get('country') || 'India',
      pincode: get('postal_code'),
      latitude: pos.lat,
      longitude: pos.lng
    });
  }
}
