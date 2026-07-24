// onboarding.component.ts
import { Component, OnInit, signal, WritableSignal } from '@angular/core';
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
export class Onboarding {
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

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initializeFormSections();
    this.initializeFormData();
  }

  /**
   * Initialize form sections with all fields
   */
  private initializeFormSections(): void {
    this.formSections = [
      // ============================================
      // STEP 1: Business Information
      // ============================================
      {
        id: 'business-info',
        title: 'Business Information',
        subtitle: 'Tell us about your business',
        icon: 'business',
        step: 1,
        fields: [
          {
            key: 'storeName',
            label: 'Store Name',
            type: 'text',
            required: true,
            placeholder: 'e.g. ABC Super Market',
            hint: 'Your official business name'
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
            label: 'Business Description',
            type: 'textarea',
            required: false,
            placeholder: 'Describe your business...',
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
        subtitle: 'Who owns this business?',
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
            key: 'dob',
            label: 'Date of Birth',
            type: 'date',
            required: false,
            placeholder: 'DD/MM/YYYY'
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
            required: true,
            placeholder: '17.3912',
            hint: 'For delivery services'
          },
          {
            key: 'longitude',
            label: 'Longitude',
            type: 'number',
            required: true,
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
      // STEP 5: Operations Configuration
      // ============================================
      {
        id: 'operations-config',
        title: 'Operations Configuration',
        subtitle: 'Working hours, delivery, billing & payments',
        icon: 'settings',
        step: 5,
        fields: [
          // Working Hours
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

          // Delivery Configuration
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
            placeholder: '100',
            hint: 'Minimum order value for delivery'
          },
          {
            key: 'deliveryCharge',
            label: 'Delivery Charge (₹)',
            type: 'number',
            required: false,
            placeholder: '30',
            hint: 'Standard delivery charge'
          },
          {
            key: 'freeDeliveryAbove',
            label: 'Free Delivery Above (₹)',
            type: 'number',
            required: false,
            placeholder: '500',
            hint: 'Free delivery for orders above this amount'
          },

          // Billing Configuration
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
            key: 'currency',
            label: 'Currency',
            type: 'select',
            required: true,
            defaultValue: 'INR',
            options: [
              { label: 'Indian Rupee (₹)', value: 'INR' },
              { label: 'US Dollar ($)', value: 'USD' },
              { label: 'Euro (€)', value: 'EUR' },
              { label: 'British Pound (£)', value: 'GBP' }
            ]
          },
          {
            key: 'taxCalculation',
            label: 'Tax Calculation',
            type: 'select',
            required: true,
            defaultValue: 'exclusive',
            options: [
              { label: 'Inclusive (Price includes tax)', value: 'inclusive' },
              { label: 'Exclusive (Tax added at checkout)', value: 'exclusive' }
            ]
          },

          // Payment Configuration
          {
            key: 'paymentCash',
            label: 'Cash',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'paymentUPI',
            label: 'UPI',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'paymentCreditCard',
            label: 'Credit Card',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'paymentDebitCard',
            label: 'Debit Card',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'paymentNetBanking',
            label: 'Net Banking',
            type: 'checkbox',
            required: false,
            defaultValue: false
          },
          {
            key: 'paymentWallet',
            label: 'Wallet',
            type: 'checkbox',
            required: false,
            defaultValue: false
          },

          // Bank Details
          {
            key: 'accountHolderName',
            label: 'Account Holder Name',
            type: 'text',
            required: false,
            placeholder: 'As per bank records'
          },
          {
            key: 'bankName',
            label: 'Bank Name',
            type: 'text',
            required: false,
            placeholder: 'State Bank of India'
          },
          {
            key: 'accountNumber',
            label: 'Account Number',
            type: 'text',
            required: false,
            placeholder: '1234567890'
          },
          {
            key: 'ifscCode',
            label: 'IFSC Code',
            type: 'text',
            required: false,
            placeholder: 'SBIN0001234'
          },
          {
            key: 'bankBranch',
            label: 'Bank Branch',
            type: 'text',
            required: false,
            placeholder: 'Main Branch'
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
          // Marketplace Settings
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
            key: 'deliveryEnabled',
            label: 'Delivery Enabled',
            type: 'radio',
            required: true,
            defaultValue: true,
            options: [
              { label: 'Yes', value: true },
              { label: 'No', value: false }
            ]
          },

          // Inventory Settings
          {
            key: 'barcodeEnabled',
            label: 'Barcode Enabled',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'lowStockAlert',
            label: 'Low Stock Alert',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'autoStockDeduction',
            label: 'Auto Stock Deduction',
            type: 'checkbox',
            required: false,
            defaultValue: true
          },
          {
            key: 'stockApprovalRequired',
            label: 'Stock Approval Required',
            type: 'checkbox',
            required: false,
            defaultValue: false
          },

          // Additional Fields
          {
            key: 'storeBanner',
            label: 'Store Banner Image',
            type: 'file',
            required: false,
            accept: 'image/*',
            hint: 'Banner image for marketplace display (1200x400px)'
          },
          {
            key: 'estimatedDeliveryTime',
            label: 'Estimated Delivery Time (minutes)',
            type: 'number',
            required: false,
            placeholder: '30',
            hint: 'Average delivery time for customers'
          },
          {
            key: 'commissionPercentage',
            label: 'Commission Percentage (%)',
            type: 'number',
            required: false,
            placeholder: '10',
            hint: 'Platform commission for each order'
          },
          {
            key: 'supportContact',
            label: 'Support Contact Number',
            type: 'tel',
            required: false,
            placeholder: '9876543210',
            hint: 'Customer support number'
          },
          {
            key: 'returnPolicy',
            label: 'Return Policy',
            type: 'textarea',
            required: false,
            placeholder: 'Describe your return policy...'
          },

          // Agreement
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
      });
    });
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
      }
    }
  }

  /**
   * Move to previous step
   */
  prevStep(): void {
    if (this.currentStep() > 0) {
      this.currentStep.update(v => v - 1);
    }
  }

  /**
   * Go to specific step
   */
  goToStep(step: number): void {
    if (step >= 0 && step < this.totalSteps) {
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
      
      // Simulate API call
      setTimeout(() => {
        this.isSubmitting = false;
        this.isApproved = true;
        this.snackBar.open('🎉 Store onboarding submitted successfully!', 'Close', {
          duration: 5000,
          panelClass: ['success-snackbar']
        });
        console.log('Onboarding Data:', this.formData);
      }, 2000);
    }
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
   * Get step status
   */
  getStepStatus(step: number): 'active' | 'completed' | 'pending' {
    if (step < this.currentStep()) {
      return 'completed';
    } else if (step === this.currentStep()) {
      return 'active';
    } else {
      return 'pending';
    }
  }
}
