// src/interfaces/warehouse/user.ts
export interface User {
  role_id: number;
  user_id: number;
  username: string;      // Required - email/username
  firstname: string;
  lastname: string;
  email: string;        // Optional if username is used as email
  role: string;
  is_active: boolean;
  // Optional additional fields
  employee_code?: string;
  mobilenumber?: string;
}