// category.interface.ts
export interface Category {
allowDiscount: any;
featuredCategory: any;
stockTracking: any;
  // Database fields (exact match)
  category_id?: number;
  category_name: string;
  category_code: string;
  category_type: string;
  parent_category_id: number | null;
  description: string;
  image_url: string | null;
  display_order: number | null;
  is_active: boolean;
  default_unit: string;
  low_stock_alert: number | null;
  reorder_level: number | null;
  is_barcode_required: boolean;
  is_batch_required: boolean;
  is_expiry_required: boolean;
  is_manufacturing_required: boolean;
  is_stock_tracking_enabled: boolean;
  is_gst_applicable: boolean;
  gst_percentage: number;
  hsn_code: string;
  is_marketplace_visible: boolean;
  is_featured: boolean;
  is_discount_allowed: boolean;
  is_return_allowed: boolean;
  sort_priority: number | null;
  remarks: string;
  created_by?: string;
  created_date?: Date;
  modified_by?: string;
  modified_date?: Date;
  
  // UI helper fields (not sent to API)
  parentCategoryName?: string;
  categoryImage?: File | string | null;
  tags?: string[];
  productCount?: number;
  status?: 'active' | 'inactive'; // Converted from is_active
}