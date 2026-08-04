import { Component, OnInit, signal, WritableSignal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';
import { WarehouseService } from '../../services/warehouses/warehouses';

// ============================================
// INTERFACES
// ============================================
export interface FormField {
  key: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file' | 'hidden';
  required?: boolean;
  placeholder?: string;
  options?: { label: string; value: any }[];
  defaultValue?: any;
  validation?: (value: any) => string | null;
  disabled?: boolean;
  hint?: string;
  class?: string;
  icon?: string;
  multiple?: boolean;
  accept?: string;
}

export interface FormSection {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  fields: FormField[];
  step: number;
}

export interface OnboardingData {
  [key: string]: any;
}

export interface StoreOnboardingData {
  action: string;
  request_id: number;
  request_number: string;
  store_name: string;
  store_type: string;
  contact_person: string;
  contact_number: string;
  email: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  latitude?: string;
  longitude?: string;
  expected_opening_date: string;
  operating_hours: string;
  justification: string;
  warehouse_id: number;
}

@Component({
  selector: 'app-onboarding',
  imports: [
    CommonModule,
    FormsModule,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.css',
})
export class Onboarding implements OnInit {
  // Current step
  currentStep: WritableSignal<number> = signal(0);
  totalSteps = 6;

  // Form data
  formData: OnboardingData = {};

  // Form sections configuration
  formSections: FormSection[] = [];

  // Validation errors
  errors: { [key: string]: string } = {};

  // Loading state
  isSubmitting = false;
  isApproved = false;

  // User Role
  userRoleId: number = 0;
  isStoreOnboarding: boolean = false;
  isWarehouseOnboarding: boolean = false;

  // Onboarding data from localStorage
  private onboardingData: StoreOnboardingData | null = null;

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private authService: GetLoginFromTokenService,
    private storeService: StoreService,
    private warehouseService: WarehouseService
  ) {}

  ngOnInit(): void {
    this.checkLocalStorageData();
    this.getUserRole();
    this.initializeFormSections();
    this.initializeFormData();
    this.autofillFormData();
  }

  /**
   * Check if there's onboarding data in localStorage
   */
  private checkLocalStorageData(): void {
    const action = localStorage.getItem('onboardingAction');
    const data = localStorage.getItem('onboardingData');
    
    if (action === 'store' && data) {
      try {
        this.onboardingData = JSON.parse(data);
        this.isStoreOnboarding = true;
        console.log('Store onboarding data found:', this.onboardingData);
      } catch (e) {
        console.error('Error parsing onboarding data:', e);
        this.onboardingData = null;
      }
    } else {
      // Clear if no valid data
      localStorage.removeItem('onboardingAction');
      localStorage.removeItem('onboardingData');
    }
  }

  /**
   * Get user role from token
   */
  getUserRole(): void {
    const currentUser = this.authService.currentUser();
    if (currentUser) {
      this.userRoleId = currentUser.role_id || 0;
      // If we have onboarding data, force store onboarding
      if (this.onboardingData) {
        this.isStoreOnboarding = true;
        this.isWarehouseOnboarding = false;
      } else {
        this.isStoreOnboarding = this.userRoleId === 5;
        this.isWarehouseOnboarding = [1, 2, 3].includes(this.userRoleId);
      }
      console.log('User Role ID:', this.userRoleId);
      console.log('Store Onboarding:', this.isStoreOnboarding);
      console.log('Warehouse Onboarding:', this.isWarehouseOnboarding);
      console.log('Has Onboarding Data:', !!this.onboardingData);
    }
  }

  /**
   * Initialize form sections based on user role
   */
  private initializeFormSections(): void {
    if (this.isStoreOnboarding) {
      this.formSections = this.getStoreOnboardingSections();
      this.totalSteps = 6;
    } else if (this.isWarehouseOnboarding) {
      this.formSections = this.getWarehouseOnboardingSections();
      this.totalSteps = 4;
    } else {
      // Default fallback
      this.formSections = this.getStoreOnboardingSections();
      this.totalSteps = 6;
    }
  }

  /**
   * Initialize form data with default values
   */
  private initializeFormData(): void {
    this.formSections.forEach(section => {
      section.fields.forEach(field => {
        if (field.defaultValue !== undefined) {
          this.formData[field.key] = field.defaultValue;
        }
        if (field.type === 'file') {
          this.formData[field.key] = null;
        }
        if (field.key === 'storeCode') {
          this.formData['storeCode'] = this.generateStoreCode();
        }
        if (field.key === 'warehouseCode') {
          this.formData['warehouseCode'] = this.generateWarehouseCode();
        }
      });
    });
  }

  /**
   * Auto-fill form data from localStorage
   */
  private autofillFormData(): void {
    if (!this.onboardingData) return;

    console.log('Auto-filling form with data:', this.onboardingData);

    // Map store data to form fields
    const mapping: { [key: string]: string } = {
      'storeName': 'store_name',
      'storeType': 'store_type',
      'ownerName': 'contact_person',
      'ownerMobile': 'contact_number',
      'ownerEmail': 'email',
      'addressLine1': 'address_line1',
      'addressLine2': 'address_line2',
      'city': 'city',
      'state': 'state',
      'country': 'country',
      'pincode': 'pincode',
      'latitude': 'latitude',
      'longitude': 'longitude',
      'operatingHours': 'operating_hours',
      'openingTime': 'opening_time',
      'closingTime': 'closing_time',
      'expectedOpeningDate': 'expected_opening_date'
    };

    // Fill the form data
    Object.keys(mapping).forEach(formKey => {
      const dataKey = mapping[formKey];
      if (this.onboardingData && this.onboardingData[dataKey as keyof StoreOnboardingData] !== undefined) {
        const value = this.onboardingData[dataKey as keyof StoreOnboardingData];
        if (value !== null && value !== '') {
          this.formData[formKey] = value;
          console.log(`Auto-filled ${formKey} with:`, value);
        }
      }
    });

    // Handle special fields
    if (this.onboardingData.store_name) {
      this.formData['storeName'] = this.onboardingData.store_name;
    }
    if (this.onboardingData.contact_person) {
      this.formData['ownerName'] = this.onboardingData.contact_person;
    }
    if (this.onboardingData.contact_number) {
      this.formData['ownerMobile'] = this.onboardingData.contact_number;
    }
    if (this.onboardingData.email) {
      this.formData['ownerEmail'] = this.onboardingData.email;
    }

    // Set store type
    if (this.onboardingData.store_type) {
      this.formData['businessType'] = this.onboardingData.store_type;
    }

    // Extract opening and closing time from operating_hours
    if (this.onboardingData.operating_hours) {
      const hours = this.onboardingData.operating_hours;
      if (hours.includes(' - ')) {
        const parts = hours.split(' - ');
        if (parts.length === 2) {
          this.formData['openingTime'] = parts[0].trim();
          this.formData['closingTime'] = parts[1].trim();
        }
      } else {
        this.formData['operatingHours'] = hours;
      }
    }

    // Set expected opening date
    if (this.onboardingData.expected_opening_date) {
      this.formData['openingDate'] = this.onboardingData.expected_opening_date;
      this.formData['expectedOpeningDate'] = this.onboardingData.expected_opening_date;
    }

    // Set justification as description
    if (this.onboardingData.justification) {
      this.formData['description'] = this.onboardingData.justification;
    }

    // Set warehouse_id
    if (this.onboardingData.warehouse_id) {
      this.formData['warehouseId'] = this.onboardingData.warehouse_id;
    }

    // Set request number
    if (this.onboardingData.request_number) {
      this.formData['requestNumber'] = this.onboardingData.request_number;
    }

    console.log('Form data after autofill:', this.formData);
  }

  /**
   * Get Store Onboarding Sections (For Warehouse Manager - role_id 5)
   */
  private getStoreOnboardingSections(): FormSection[] {
    return [
      // ============================================
      // STEP 1: Business Information
      // ============================================
      {
        id: 'business-info',
        title: 'Business Information',
        subtitle: 'Tell us about your store',
        icon: 'business',
        step: 1,
        fields: [
          {
            key: 'storeName',
            label: 'Store Name',
            type: 'text',
            required: true,
            placeholder: 'e.g. ABC Super Market',
            hint: 'Your official store name'
          },
          {
            key: 'displayName',
            label: 'Business Display Name',
            type: 'text',
            required: true,
            placeholder: 'e.g. ABC Store',
            hint: 'Name shown to customers on the marketplace'
          },
          {
            key: 'businessType',
            label: 'Business Type',
            type: 'select',
            required: true,
            placeholder: 'Select business type',
            options: [
              { label: 'Grocery', value: 'grocery' },
              { label: 'Pharmacy', value: 'pharmacy' },
              { label: 'Electronics', value: 'electronics' },
              { label: 'Bakery', value: 'bakery' },
              { label: 'Restaurant', value: 'restaurant' },
              { label: 'Clothing', value: 'clothing' },
              { label: 'Hardware', value: 'hardware' },
              { label: 'Furniture', value: 'furniture' },
              { label: 'Books', value: 'books' },
              { label: 'Retail Store', value: 'Retail Store' },
              { label: 'Wholesale Store', value: 'Wholesale Store' },
              { label: 'Other', value: 'other' }
            ]
          },
          {
            key: 'storeCode',
            label: 'Store Code',
            type: 'text',
            required: false,
            disabled: true,
            placeholder: 'Auto-generated'
          },
          {
            key: 'description',
            label: 'Store Description',
            type: 'textarea',
            required: false,
            placeholder: 'Describe your store...',
            hint: 'Brief description about your store'
          }
        ]
      },

      // ============================================
      // STEP 2: Owner & Login Information
      // ============================================
      {
        id: 'owner-info',
        title: 'Owner & Login Details',
        subtitle: 'Who owns this store?',
        icon: 'person',
        step: 2,
        fields: [
          {
            key: 'ownerName',
            label: 'Owner Name',
            type: 'text',
            required: true,
            placeholder: 'Full name of the owner'
          },
          {
            key: 'ownerEmail',
            label: 'Email Address',
            type: 'email',
            required: true,
            placeholder: 'owner@business.com',
            validation: (value) => {
              if (value && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)) {
                return 'Please enter a valid email address';
              }
              return null;
            }
          },
          {
            key: 'ownerMobile',
            label: 'Mobile Number',
            type: 'tel',
            required: true,
            placeholder: '9876543210',
            validation: (value) => {
              if (value && !/^[0-9]{10}$/.test(value)) {
                return 'Please enter a valid 10-digit mobile number';
              }
              return null;
            }
          },
          {
            key: 'alternateMobile',
            label: 'Alternate Mobile',
            type: 'tel',
            required: false,
            placeholder: '9876543211'
          },
          {
            key: 'username',
            label: 'Username',
            type: 'text',
            required: true,
            placeholder: 'Auto-generated or custom username',
            hint: 'Used for login access'
          },
          {
            key: 'temporaryPassword',
            label: 'Temporary Password',
            type: 'password',
            required: false,
            disabled: true,
            placeholder: 'Auto-generated',
            hint: 'Will be sent via email after approval'
          }
        ]
      },

      // ============================================
      // STEP 3: Store Address & Location
      // ============================================
      {
        id: 'address-location',
        title: 'Address & Location',
        subtitle: 'Where is your store located?',
        icon: 'location_on',
        step: 3,
        fields: [
          {
            key: 'addressLine1',
            label: 'Address Line 1',
            type: 'text',
            required: true,
            placeholder: 'Shop #123, Main Road'
          },
          {
            key: 'addressLine2',
            label: 'Address Line 2',
            type: 'text',
            required: false,
            placeholder: 'Near City Center'
          },
          {
            key: 'area',
            label: 'Area / Locality',
            type: 'text',
            required: true,
            placeholder: 'Downtown'
          },
          {
            key: 'landmark',
            label: 'Landmark',
            type: 'text',
            required: false,
            placeholder: 'Near City Hospital'
          },
          {
            key: 'city',
            label: 'City',
            type: 'text',
            required: true,
            placeholder: 'Mumbai'
          },
          {
            key: 'district',
            label: 'District',
            type: 'text',
            required: true,
            placeholder: 'Mumbai'
          },
          {
            key: 'state',
            label: 'State',
            type: 'text',
            required: true,
            placeholder: 'Maharashtra'
          },
          {
            key: 'country',
            label: 'Country',
            type: 'text',
            required: true,
            placeholder: 'India',
            defaultValue: 'India'
          },
          {
            key: 'pincode',
            label: 'Pincode',
            type: 'number',
            required: true,
            placeholder: '400001'
          },
          {
            key: 'latitude',
            label: 'Latitude',
            type: 'number',
            required: false,
            placeholder: '17.3912',
            hint: 'For delivery services'
          },
          {
            key: 'longitude',
            label: 'Longitude',
            type: 'number',
            required: false,
            placeholder: '78.4744',
            hint: 'For delivery services'
          },
          {
            key: 'deliveryRadius',
            label: 'Delivery Radius (KM)',
            type: 'number',
            required: true,
            placeholder: '5',
            defaultValue: 5
          }
        ]
      },

      // ============================================
      // STEP 4: Business Details & Documents
      // ============================================
      {
        id: 'business-details',
        title: 'Business Details & Documents',
        subtitle: 'Licenses and verification',
        icon: 'verified',
        step: 4,
        fields: [
          {
            key: 'gstNumber',
            label: 'GST Number',
            type: 'text',
            required: false,
            placeholder: '22AAAAA0000A1Z5',
            hint: 'Required for billing'
          },
          {
            key: 'panNumber',
            label: 'PAN Number',
            type: 'text',
            required: false,
            placeholder: 'AAAAA0000A'
          },
          {
            key: 'fssaiLicense',
            label: 'FSSAI License',
            type: 'text',
            required: false,
            placeholder: '11234567890123',
            hint: 'Required for food/grocery stores'
          },
          {
            key: 'drugLicense',
            label: 'Drug License',
            type: 'text',
            required: false,
            placeholder: 'DL-12345',
            hint: 'Required for pharmacies'
          },
          {
            key: 'tradeLicense',
            label: 'Trade License',
            type: 'text',
            required: false,
            placeholder: 'TL-12345'
          },
          {
            key: 'shopPhoto',
            label: 'Shop Photo',
            type: 'file',
            required: true,
            accept: 'image/*',
            hint: 'Upload a photo of your store front'
          },
          {
            key: 'ownerPhoto',
            label: 'Owner Photo',
            type: 'file',
            required: true,
            accept: 'image/*',
            hint: 'Upload a passport size photo'
          },
          {
            key: 'gstCertificate',
            label: 'GST Certificate',
            type: 'file',
            required: false,
            accept: '.pdf,.jpg,.png',
            hint: 'PDF or image format'
          },
          {
            key: 'addressProof',
            label: 'Address Proof',
            type: 'file',
            required: true,
            accept: '.pdf,.jpg,.png',
            hint: 'Electricity bill, Rent agreement, etc.'
          }
        ]
      },

      // ============================================
      // STEP 5: Store Configuration
      // ============================================
      {
        id: 'store-config',
        title: 'Store Configuration',
        subtitle: 'Working hours, delivery & payment settings',
        icon: 'settings',
        step: 5,
        fields: [
          {
            key: 'openingTime',
            label: 'Opening Time',
            type: 'text',
            required: true,
            placeholder: '09:00 AM'
          },
          {
            key: 'closingTime',
            label: 'Closing Time',
            type: 'text',
            required: true,
            placeholder: '09:00 PM'
          },
          {
            key: 'weeklyOff',
            label: 'Weekly Off',
            type: 'select',
            required: false,
            options: [
              { label: 'No Weekly Off', value: 'none' },
              { label: 'Sunday', value: 'sunday' },
              { label: 'Monday', value: 'monday' },
              { label: 'Tuesday', value: 'tuesday' },
              { label: 'Wednesday', value: 'wednesday' },
              { label: 'Thursday', value: 'thursday' },
              { label: 'Friday', value: 'friday' },
              { label: 'Saturday', value: 'saturday' }
            ]
          },
          {
            key: 'is24x7',
            label: '24x7 Store',
            type: 'radio',
            required: true,
            defaultValue: false,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'deliveryAvailable',
            label: 'Delivery Available',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'pickupAvailable',
            label: 'Pickup Available',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'minimumOrder',
            label: 'Minimum Order (₹)',
            type: 'number',
            required: false,
            placeholder: '100'
          },
          {
            key: 'deliveryCharge',
            label: 'Delivery Charge (₹)',
            type: 'number',
            required: false,
            placeholder: '30'
          },
          {
            key: 'freeDeliveryAbove',
            label: 'Free Delivery Above (₹)',
            type: 'number',
            required: false,
            placeholder: '500'
          },
          {
            key: 'gstEnabled',
            label: 'GST Enabled',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'paymentMethods',
            label: 'Payment Methods Accepted',
            type: 'select',
            required: true,
            multiple: true,
            options: [
              { label: 'Cash', value: 'cash' },
              { label: 'UPI', value: 'upi' },
              { label: 'Credit Card', value: 'credit_card' },
              { label: 'Debit Card', value: 'debit_card' },
              { label: 'Net Banking', value: 'net_banking' },
              { label: 'Wallet', value: 'wallet' }
            ]
          },
          {
            key: 'bankAccount',
            label: 'Bank Account Details',
            type: 'textarea',
            required: false,
            placeholder: 'Account Holder Name, Bank Name, Account Number, IFSC Code'
          }
        ]
      },

      // ============================================
      // STEP 6: Marketplace & Review
      // ============================================
      {
        id: 'marketplace-review',
        title: 'Marketplace Settings & Review',
        subtitle: 'Finalize and submit for approval',
        icon: 'storefront',
        step: 6,
        fields: [
          {
            key: 'visibleToCustomers',
            label: 'Visible to Customers',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes (Show on marketplace)', value: true },
              { label: 'No (Hidden from customers)', value: false }
            ]
          },
          {
            key: 'acceptOnlineOrders',
            label: 'Accept Online Orders',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'autoAcceptOrders',
            label: 'Auto Accept Orders',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes (Auto accept all orders)', value: true },
              { label: 'No (Manual confirmation required)', value: false }
            ]
          },
          {
            key: 'returnPolicy',
            label: 'Return Policy',
            type: 'textarea',
            required: false,
            placeholder: 'Describe your return policy...'
          },
          {
            key: 'agreeTerms',
            label: 'I agree to the Terms of Service and Privacy Policy',
            type: 'checkbox',
            required: true,
            defaultValue: false
          }
        ]
      }
    ];
  }

  /**
   * Get Warehouse Onboarding Sections (For Admin/Manager - role_id 1,2,3)
   */
  private getWarehouseOnboardingSections(): FormSection[] {
    return [
      // ============================================
      // STEP 1: Warehouse Basic Information
      // ============================================
      {
        id: 'warehouse-basic',
        title: 'Warehouse Basic Information',
        subtitle: 'Tell us about your warehouse',
        icon: 'warehouse',
        step: 1,
        fields: [
          {
            key: 'warehouseName',
            label: 'Warehouse Name',
            type: 'text',
            required: true,
            placeholder: 'e.g. Central Warehouse',
            hint: 'Official warehouse name'
          },
          {
            key: 'warehouseCode',
            label: 'Warehouse Code',
            type: 'text',
            required: false,
            disabled: true,
            placeholder: 'Auto-generated'
          },
          {
            key: 'warehouseType',
            label: 'Warehouse Type',
            type: 'select',
            required: true,
            placeholder: 'Select warehouse type',
            options: [
              { label: 'Central Warehouse', value: 'Central Warehouse' },
              { label: 'Regional Warehouse', value: 'Regional Warehouse' },
              { label: 'Cold Storage', value: 'Cold Storage' },
              { label: 'Distribution Center', value: 'Distribution Center' }
            ]
          },
          {
            key: 'description',
            label: 'Description',
            type: 'textarea',
            required: false,
            placeholder: 'Describe your warehouse...'
          }
        ]
      },

      // ============================================
      // STEP 2: Location & Contact
      // ============================================
      {
        id: 'warehouse-location',
        title: 'Location & Contact',
        subtitle: 'Where is your warehouse located?',
        icon: 'location_on',
        step: 2,
        fields: [
          {
            key: 'addressLine1',
            label: 'Address Line 1',
            type: 'text',
            required: true,
            placeholder: '123 Industrial Area'
          },
          {
            key: 'addressLine2',
            label: 'Address Line 2',
            type: 'text',
            required: false,
            placeholder: 'Phase 2'
          },
          {
            key: 'city',
            label: 'City',
            type: 'text',
            required: true,
            placeholder: 'Hyderabad'
          },
          {
            key: 'state',
            label: 'State',
            type: 'text',
            required: true,
            placeholder: 'Telangana'
          },
          {
            key: 'country',
            label: 'Country',
            type: 'text',
            required: true,
            placeholder: 'India',
            defaultValue: 'India'
          },
          {
            key: 'pincode',
            label: 'Pincode',
            type: 'number',
            required: true,
            placeholder: '500001'
          },
          {
            key: 'latitude',
            label: 'Latitude',
            type: 'number',
            required: false,
            placeholder: '17.3850',
            hint: 'For mapping and delivery'
          },
          {
            key: 'longitude',
            label: 'Longitude',
            type: 'number',
            required: false,
            placeholder: '78.4867',
            hint: 'For mapping and delivery'
          },
          {
            key: 'contactPerson',
            label: 'Contact Person',
            type: 'text',
            required: true,
            placeholder: 'Ramesh Kumar'
          },
          {
            key: 'contactNumber',
            label: 'Contact Number',
            type: 'tel',
            required: true,
            placeholder: '9876543210',
            validation: (value) => {
              if (value && !/^[0-9]{10}$/.test(value)) {
                return 'Please enter a valid 10-digit mobile number';
              }
              return null;
            }
          },
          {
            key: 'email',
            label: 'Email Address',
            type: 'email',
            required: false,
            placeholder: 'warehouse@company.com',
            validation: (value) => {
              if (value && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)) {
                return 'Please enter a valid email address';
              }
              return null;
            }
          }
        ]
      },

      // ============================================
      // STEP 3: Warehouse Capacity & Facilities
      // ============================================
      {
        id: 'warehouse-capacity',
        title: 'Capacity & Facilities',
        subtitle: 'Tell us about your warehouse capacity',
        icon: 'storage',
        step: 3,
        fields: [
          {
            key: 'totalAreaSqft',
            label: 'Total Area (Sqft)',
            type: 'number',
            required: true,
            placeholder: '50000'
          },
          {
            key: 'storageCapacity',
            label: 'Storage Capacity',
            type: 'number',
            required: true,
            placeholder: '100000',
            hint: 'Maximum storage capacity in units'
          },
          {
            key: 'storageUnit',
            label: 'Storage Unit',
            type: 'select',
            required: true,
            placeholder: 'Select storage unit',
            options: [
              { label: 'Square Feet', value: 'Sqft' },
              { label: 'Racks', value: 'Rack' },
              { label: 'Pallets', value: 'Pallet' },
              { label: 'Tons', value: 'Ton' },
              { label: 'Cubic Meters', value: 'Cubic Meter' }
            ]
          },
          {
            key: 'numberOfRacks',
            label: 'Number of Racks',
            type: 'number',
            required: false,
            placeholder: '200'
          },
          {
            key: 'numberOfSections',
            label: 'Number of Sections',
            type: 'number',
            required: false,
            placeholder: '10'
          },
          {
            key: 'temperatureControl',
            label: 'Temperature Control',
            type: 'radio',
            required: true,
            defaultValue: false,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'coldStorageAvailable',
            label: 'Cold Storage Available',
            type: 'radio',
            required: true,
            defaultValue: false,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'securityAvailable',
            label: 'Security System Available',
            type: 'radio',
            required: true,
            defaultValue: false,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },
          {
            key: 'operatingHours',
            label: 'Operating Hours',
            type: 'text',
            required: false,
            placeholder: '9:00 AM - 6:00 PM'
          },
          {
            key: 'openingDate',
            label: 'Opening Date',
            type: 'date',
            required: true
          }
        ]
      },

      // ============================================
      // STEP 4: Warehouse Management & Review
      // ============================================
      {
        id: 'warehouse-management',
        title: 'Management & Review',
        subtitle: 'Assign manager and finalize',
        icon: 'people_outline',
        step: 4,
        fields: [
          {
            key: 'warehouseManager',
            label: 'Warehouse Manager',
            type: 'select',
            required: true,
            placeholder: 'Select manager',
            options: [
              // Will be populated from API
            ]
          },
          {
            key: 'isActive',
            label: 'Status',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Active', value: true },
              { label: 'Inactive', value: false }
            ]
          },
          {
            key: 'agreeTerms',
            label: 'I confirm all information is correct',
            type: 'checkbox',
            required: true,
            defaultValue: false
          }
        ]
      }
    ];
  }

  /**
   * Generate Store Code
   */
  generateStoreCode(): string {
    const prefix = 'ST';
    const timestamp = Date.now().toString().slice(-4);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  /**
   * Generate Warehouse Code
   */
  generateWarehouseCode(): string {
    const prefix = 'WH';
    const timestamp = Date.now().toString().slice(-4);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  /**
   * Get fields for current step
   */
  getCurrentFields(): FormField[] {
    const section = this.formSections.find(s => s.step === this.currentStep() + 1);
    return section ? section.fields : [];
  }

  /**
   * Get current section title
   */
  getCurrentSectionTitle(): string {
    const section = this.formSections.find(s => s.step === this.currentStep() + 1);
    return section ? section.title : '';
  }

  /**
   * Get current section subtitle
   */
  getCurrentSectionSubtitle(): string {
    const section = this.formSections.find(s => s.step === this.currentStep() + 1);
    return section ? section.subtitle : '';
  }

  /**
   * Get current section icon
   */
  getCurrentSectionIcon(): string {
    const section = this.formSections.find(s => s.step === this.currentStep() + 1);
    return section ? section.icon : '';
  }

  /**
   * Move to next step
   */
  nextStep(): void {
    if (this.validateStep()) {
      if (this.currentStep() < this.totalSteps - 1) {
        this.currentStep.update(v => v + 1);
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  /**
   * Move to previous step
   */
  prevStep(): void {
    if (this.currentStep() > 0) {
      this.currentStep.update(v => v - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * Go to specific step
   */
  goToStep(step: number): void {
    if (step >= 0 && step < this.totalSteps && step <= this.currentStep()) {
      this.currentStep.set(step);
    }
  }

  /**
   * Validate current step fields
   */
  validateStep(): boolean {
    const fields = this.getCurrentFields();
    let isValid = true;
    this.errors = {};

    fields.forEach(field => {
      if (field.required) {
        const value = this.formData[field.key];
        if (value === undefined || value === null || value === '') {
          this.errors[field.key] = `${field.label} is required`;
          isValid = false;
        }
        if (field.type === 'checkbox' && !value) {
          this.errors[field.key] = `${field.label} is required`;
          isValid = false;
        }
        if (field.type === 'file' && !value) {
          this.errors[field.key] = `${field.label} is required`;
          isValid = false;
        }
      }
      if (field.validation) {
        const error = field.validation(this.formData[field.key]);
        if (error) {
          this.errors[field.key] = error;
          isValid = false;
        }
      }
    });

    if (!isValid) {
      this.snackBar.open('Please fill all required fields correctly', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
    }

    return isValid;
  }

  /**
   * Handle file upload
   */
  onFileChange(event: any, fieldKey: string): void {
    const file = event.target.files[0];
    if (file) {
      this.formData[fieldKey] = file;
    }
  }

  /**
   * Submit onboarding
   */
  onSubmit(): void {
    if (this.validateStep()) {
      this.isSubmitting = true;
      
      // Prepare data based on role
      const payload = this.preparePayload();
      
      if (this.isStoreOnboarding) {
        // Store onboarding submission
        this.storeService.createStore(payload).subscribe({
          next: (res: any) => {
            this.isSubmitting = false;
            if (res.status) {
              this.isApproved = true;
              // Clear localStorage after successful submission
              localStorage.removeItem('onboardingAction');
              localStorage.removeItem('onboardingData');
              this.snackBar.open('🎉 Store onboarding submitted successfully!', 'Close', {
                duration: 5000,
                panelClass: ['success-snackbar']
              });
              console.log('Store Onboarding Data:', this.formData);
            } else {
              this.snackBar.open(res.message || 'Failed to submit store onboarding', 'Close', {
                duration: 3000,
                panelClass: ['error-snackbar']
              });
            }
          },
          error: (error) => {
            this.isSubmitting = false;
            console.error('Error submitting store:', error);
            this.snackBar.open('Error submitting store. Please try again.', 'Close', {
              duration: 3000,
              panelClass: ['error-snackbar']
            });
          }
        });
      } else if (this.isWarehouseOnboarding) {
        // Warehouse onboarding submission
        this.warehouseService.createWarehouse(payload).subscribe({
          next: (res: any) => {
            this.isSubmitting = false;
            if (res.status) {
              this.isApproved = true;
              this.snackBar.open('🏭 Warehouse onboarding submitted successfully!', 'Close', {
                duration: 5000,
                panelClass: ['success-snackbar']
              });
              console.log('Warehouse Onboarding Data:', this.formData);
            } else {
              this.snackBar.open(res.message || 'Failed to submit warehouse onboarding', 'Close', {
                duration: 3000,
                panelClass: ['error-snackbar']
              });
            }
          },
          error: (error) => {
            this.isSubmitting = false;
            console.error('Error submitting warehouse:', error);
            this.snackBar.open('Error submitting warehouse. Please try again.', 'Close', {
              duration: 3000,
              panelClass: ['error-snackbar']
            });
          }
        });
      } else {
        // Fallback - simulate API call
        setTimeout(() => {
          this.isSubmitting = false;
          this.isApproved = true;
          this.snackBar.open('🎉 Onboarding submitted successfully!', 'Close', {
            duration: 5000,
            panelClass: ['success-snackbar']
          });
          console.log('Onboarding Data:', this.formData);
        }, 2000);
      }
    }
  }

  /**
   * Prepare payload based on role
   */
  private preparePayload(): any {
    const currentUser = this.authService.currentUser();
    const payload: any = {
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString()
    };

    if (this.isStoreOnboarding) {
      // Map store fields
      payload.store_name = this.formData['storeName'];
      payload.store_code = this.formData['storeCode'];
      payload.display_name = this.formData['displayName'];
      payload.business_type = this.formData['businessType'];
      payload.description = this.formData['description'];
      payload.owner_name = this.formData['ownerName'];
      payload.owner_email = this.formData['ownerEmail'];
      payload.owner_mobile = this.formData['ownerMobile'];
      payload.alternate_mobile = this.formData['alternateMobile'];
      payload.username = this.formData['username'];
      payload.address_line1 = this.formData['addressLine1'];
      payload.address_line2 = this.formData['addressLine2'];
      payload.area = this.formData['area'];
      payload.landmark = this.formData['landmark'];
      payload.city = this.formData['city'];
      payload.district = this.formData['district'];
      payload.state = this.formData['state'];
      payload.country = this.formData['country'];
      payload.pincode = this.formData['pincode'];
      payload.latitude = this.formData['latitude'];
      payload.longitude = this.formData['longitude'];
      payload.delivery_radius = this.formData['deliveryRadius'];
      payload.opening_time = this.formData['openingTime'];
      payload.closing_time = this.formData['closingTime'];
      payload.weekly_off = this.formData['weeklyOff'];
      payload.is_24x7 = this.formData['is24x7'];
      payload.delivery_available = this.formData['deliveryAvailable'];
      payload.pickup_available = this.formData['pickupAvailable'];
      payload.minimum_order = this.formData['minimumOrder'];
      payload.delivery_charge = this.formData['deliveryCharge'];
      payload.free_delivery_above = this.formData['freeDeliveryAbove'];
      payload.gst_enabled = this.formData['gstEnabled'];
      payload.payment_methods = this.formData['paymentMethods'];
      payload.bank_account = this.formData['bankAccount'];
      payload.visible_to_customers = this.formData['visibleToCustomers'];
      payload.accept_online_orders = this.formData['acceptOnlineOrders'];
      payload.auto_accept_orders = this.formData['autoAcceptOrders'];
      payload.return_policy = this.formData['returnPolicy'];
      payload.warehouse_id = this.onboardingData?.warehouse_id || this.formData['warehouseId'] || null;
      payload.request_id = this.onboardingData?.request_id || null;
      payload.request_number = this.onboardingData?.request_number || null;
      payload.is_active = true;
      payload.is_deleted = false;
    } else if (this.isWarehouseOnboarding) {
      // Map warehouse fields
      payload.warehouse_name = this.formData['warehouseName'];
      payload.warehouse_code = this.formData['warehouseCode'];
      payload.warehouse_type = this.formData['warehouseType'];
      payload.description = this.formData['description'];
      payload.address_line1 = this.formData['addressLine1'];
      payload.address_line2 = this.formData['addressLine2'];
      payload.city = this.formData['city'];
      payload.state = this.formData['state'];
      payload.country = this.formData['country'];
      payload.pincode = this.formData['pincode'];
      payload.latitude = this.formData['latitude'];
      payload.longitude = this.formData['longitude'];
      payload.contact_person = this.formData['contactPerson'];
      payload.contact_number = this.formData['contactNumber'];
      payload.email = this.formData['email'];
      payload.total_area_sqft = this.formData['totalAreaSqft'];
      payload.storage_capacity = this.formData['storageCapacity'];
      payload.storage_unit = this.formData['storageUnit'];
      payload.number_of_racks = this.formData['numberOfRacks'];
      payload.number_of_sections = this.formData['numberOfSections'];
      payload.temperature_control = this.formData['temperatureControl'];
      payload.cold_storage_available = this.formData['coldStorageAvailable'];
      payload.security_available = this.formData['securityAvailable'];
      payload.operating_hours = this.formData['operatingHours'];
      payload.opening_date = this.formData['openingDate'];
      payload.warehouse_manager_id = this.formData['warehouseManager'];
      payload.is_active = this.formData['isActive'];
    }

    return payload;
  }

  /**
   * Get field error
   */
  getFieldError(key: string): string {
    return this.errors[key] || '';
  }

  /**
   * Check if field has error
   */
  hasError(key: string): boolean {
    return !!this.errors[key];
  }

  /**
   * Get progress percentage
   */
  getProgressPercentage(): number {
    return ((this.currentStep() + 1) / this.totalSteps) * 100;
  }

  /**
   * Navigate to dashboard
   */
  goToDashboard(): void {
    this.router.navigate(['/home']);
  }
}