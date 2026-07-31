// Interfaces
export interface User {
  userid?: number;
  employee_code: string;
  username: string;
  firstname: string;
  lastname: string;
  mobilenumber: string;
  password?: string;
  role_id: number;
  role_name?: string;
  designation: string;
  department: string;
  parent_user: number | null;
  parent_user_name?: string;
  profile_image: string | null;
  date_of_joining: string;
  status: boolean;
  isactive: boolean;
  restrict_user: boolean;
  last_login: string | null;
  failed_login_attempts: number;
  account_locked: boolean;
  password_changed_on: string | null;
  email_verified: boolean;
  deleted: boolean;
  created_by: number | null;
  createddate: string;
  modified_by: number | null;
  modifieddate: string;
  remarks: string;
}

export interface DepartmentList{
  department_id : number;
  department_name : string;
}
export interface DesignationList{
  designation_id : number;
  designation_name : string;
}