export interface CurrentUser {
  pharmacy_staff?: boolean;
  userid: number;
  username: string;
  firstname: string;
  lastname: string;
  mobilenumber: string;

  role_id: number;
  role_name?: string;
  warehouse_id: number | null;
  parent_user: number | null;

  employee_code: string;

  isactive: boolean;
  status: boolean;
  restrict_user: boolean;

  created_by: number | null;
  modified_by: number | null;

  exp: number;
}