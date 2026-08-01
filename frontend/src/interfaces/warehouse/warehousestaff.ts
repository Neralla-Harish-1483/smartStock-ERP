// warehouse-staff.interface.ts or wherever you have it
export interface WarehouseStaff {
  warehouse_user_id?: number;
  warehouse_id: number;
  user_id: number;        // Maps to userid from API
  role_id: string | number;  // Can be string or number
  assigned_date: string;
  is_active: boolean;
  // Add optional fields from API response
  user_details?: {
    userid: number;
    employee_code: string;
    username: string;
    firstname: string;
    lastname: string;
    mobilenumber: string;
    role_id: number;
  };
}