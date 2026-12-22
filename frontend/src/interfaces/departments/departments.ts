export interface Department {
  department_id: number;
  department_name: string;
  department_code: string;
  department_description: string | null;
  is_active: boolean;
}

export interface DepartmentCreate {
  department_name: string;
  department_code: string;
  department_description: string | null;
  is_active: boolean;
}

export type DepartmentUpdate = DepartmentCreate;

export interface DepartmentListResponse {
  status: boolean;
  message?: string;
  data: Department[];
}

export interface DepartmentCreateResponse {
  status: boolean;
  message?: string;
  data?: Department;
}

export interface DepartmentActionResponse {
  status: boolean;
  message?: string;
  data?: Department;
}
