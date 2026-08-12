import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";
import { HttpClient } from "@angular/common/http";

@Injectable({
    providedIn : 'root'
})

export class ApprovalService{
    constructor(private api:ApiService){}
    
    storeApproval(payload: any){
        return this.api.put("/storeapprove",payload)
    }
    supplierApproval(payload: any) {
        return this.api.put(`/approvals/supplier`, payload);
    }
    warehouseApproval(payload: any){
        return this.api.put(`/approvals/warehouse`, payload);
    }
}