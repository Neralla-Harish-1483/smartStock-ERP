import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../api.service';

export interface MasterType {
  master_type_id: number;
  master_type_name: string;
  master_type_description: string | null;
  is_active: boolean;
}

export interface MasterItem {
  master_id: number;
  master_type_id: number;
  parent_master_id: number | null;
  master_name: string;
  master_code: string;
  master_description: string | null;
  is_active: boolean;
}

export interface MasterTypesResponse {
  status: boolean;
  message?: string;
  data: MasterType[];
}

export interface MastersResponse {
  status: boolean;
  message?: string;
  data: MasterItem[];
}

export interface MasterActionResponse {
  status: boolean;
  message?: string;
  data?: MasterType | MasterItem;
}

@Injectable({
  providedIn: 'root',
})
export class MasterService {
  constructor(private api: ApiService) {}

  getMasterTypes(): Observable<MasterTypesResponse> {
    return this.api.get<MasterTypesResponse>('/mastertypes');
  }

  createMasterType(payload: {
    master_type_name: string;
    master_type_description: string | null;
  }): Observable<MasterActionResponse> {
    return this.api.post<MasterActionResponse>('/mastertypes', payload);
  }

  updateMasterType(masterTypeId: number, payload: {
    master_type_name: string;
    master_type_description: string | null;
  }): Observable<MasterActionResponse> {
    return this.api.put<MasterActionResponse>(`/mastertypes/${masterTypeId}`, payload);
  }

  deleteMasterType(masterTypeId: number): Observable<MasterActionResponse> {
    return this.api.delete<MasterActionResponse>(`/mastertypes/${masterTypeId}`);
  }

  getMasters(masterTypeId: number): Observable<MastersResponse> {
    return this.api.get<MastersResponse>(`/masters?master_type_id=${masterTypeId}`);
  }

  createMaster(payload: {
    master_type_id: number;
    master_name: string;
    master_code: string;
    master_description: string | null;
    parent_master_id: number | null;
  }): Observable<MasterActionResponse> {
    return this.api.post<MasterActionResponse>('/masters', payload);
  }

  updateMaster(masterId: number, payload: {
    master_type_id: number;
    master_name: string;
    master_code: string;
    master_description: string | null;
    parent_master_id: number | null;
  }): Observable<MasterActionResponse> {
    return this.api.put<MasterActionResponse>(`/masters/${masterId}`, payload);
  }

  deleteMaster(masterId: number): Observable<MasterActionResponse> {
    return this.api.delete<MasterActionResponse>(`/masters/${masterId}`);
  }
}
