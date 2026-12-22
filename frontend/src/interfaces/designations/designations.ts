export interface Designation {
  designation_id: number;
  designation_name: string;
  designation_code: string;
  designation_description: string | null;
  is_active: boolean;
}

export interface DesignationCreate {
  designation_name: string;
  designation_code: string;
  designation_description: string | null;
  is_active: boolean;
}

export type DesignationUpdate = DesignationCreate;

export interface DesignationListResponse {
  status: boolean;
  message?: string;
  data: Designation[];
}

export interface DesignationCreateResponse {
  status: boolean;
  message?: string;
  data?: Designation;
}

export interface DesignationActionResponse {
  status: boolean;
  message?: string;
  data?: Designation;
}
