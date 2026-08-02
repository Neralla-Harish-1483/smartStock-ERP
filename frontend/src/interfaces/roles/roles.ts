  export interface Role {
    role_id?: number;
    role_name: string;
    role_description: string;
    is_active: boolean;
    restrict_role: boolean;
    created_by?: number;
    created_date?: string;
    modified_by?: number;
    modified_date?: string;
    is_deleted: boolean
  }
  export interface GetActiveRoles{
    role_id : number;
    role_name : string;
  }