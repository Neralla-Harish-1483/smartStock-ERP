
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
export interface IManufacturerTypes{
  manufacturer_type_id : number,
  manufacturer_type_name : string
}
export interface ICountries{
  country_id : number , 
  country_name : string
}
export interface IStates{
  state_id : number,
  state_name: string
}
export interface ITaxRegistrationTypes{
  tax_registration_type_id : number,
  tax_registration_name : string
}
export interface IndustryTypes{
  industry_type_id : number,
  industry_name : string
}
export interface ICapacityUnits{
  capacity_unit_id : number,
  capacity_unit_name : string
}
export interface ICategories{
  category_id : number,
  category_name:  string
}
export interface ISubcategories{
  category_id: number,
  category_name : string
}