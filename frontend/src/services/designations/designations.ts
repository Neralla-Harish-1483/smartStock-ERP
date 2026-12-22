import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  DesignationCreate,
  DesignationCreateResponse,
  DesignationActionResponse,
  DesignationListResponse,
  DesignationUpdate,
} from '../../interfaces/designations/designations';
import { ApiService } from '../api.service';

@Injectable({
  providedIn: 'root',
})
export class DesignationsService {
  constructor(private api: ApiService) {}

  getDesignations(): Observable<DesignationListResponse> {
    return this.api.get<DesignationListResponse>('/designations');
  }

  createDesignation(payload: DesignationCreate): Observable<DesignationCreateResponse> {
    return this.api.post<DesignationCreateResponse>('/designations', payload);
  }

  updateDesignation(id: number, payload: DesignationUpdate): Observable<DesignationActionResponse> {
    return this.api.put<DesignationActionResponse>(`/designations/${id}`, payload);
  }

  deleteDesignation(id: number): Observable<DesignationActionResponse> {
    return this.api.delete<DesignationActionResponse>(`/designations/${id}`);
  }
}
