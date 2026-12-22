import { Injectable } from '@angular/core';
import { ApiService } from '../api.service';
import {
  DepartmentCreate,
  DepartmentCreateResponse,
  DepartmentActionResponse,
  DepartmentListResponse,
  DepartmentUpdate,
} from '../../interfaces/departments/departments';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DepartmentsService {
  constructor(private api: ApiService) {}

  getDepartments(): Observable<DepartmentListResponse> {
    return this.api.get<DepartmentListResponse>('/departments');
  }

  createDepartment(payload: DepartmentCreate): Observable<DepartmentCreateResponse> {
    return this.api.post<DepartmentCreateResponse>('/departments', payload);
  }

  updateDepartment(id: number, payload: DepartmentUpdate): Observable<DepartmentActionResponse> {
    return this.api.put<DepartmentActionResponse>(`/departments/${id}`, payload);
  }

  deleteDepartment(id: number): Observable<DepartmentActionResponse> {
    return this.api.delete<DepartmentActionResponse>(`/departments/${id}`);
  }
}
