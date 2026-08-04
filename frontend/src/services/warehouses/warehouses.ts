import { Injectable } from "@angular/core";
import {ApiService} from "../api.service"
import { HttpClient } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})
export class WarehouseService{
    constructor(private api:ApiService,private http:HttpClient){}

    createWarehouse(data:any){
        return this.api.post("/createwh",data);
    }

    getWarehouseDetails(userid: number){
        return this.api.get(`/getwh/${userid}`)
    }

    generatedWarehouseCode(){
        return this.api.get("/getwc")
    }
    warehouseTypes(){
        return this.api.get("/getwt")
    }
    validatePincode(pincode: string) {
        return this.http.get(`https://api.postalpincode.in/pincode/${pincode}`);
    }
    checkingexistPincode(pincode: string){
        return this.api.post("/existpc",{ pincode })
    }
    deletewarehouse(warehouse_id: number){
        return this.api.post("/dwh",{warehouse_id})
    }
    getallwarehousemanagers(){
        return this.api.get("/wm")
    }
    getstafftowarehouse(warehouse_id: number){
        return this.api.get(`/getstaff/${warehouse_id}`)
    }
    getparentusernotassignedwh(userid: number) {
        return this.api.get(`/getusernotassignedwh/${userid}`);
    }
    addStaffToWarehouse(payload: any){
        return this.api.put("/addstafftowh", payload);
    }
    getStaffCount(warehouse_id: number){
        return this.api.get(`/getstaffcount/${warehouse_id}`);
    }
    toggleStaffS(payload: any){
        return this.api.put("/toggle",payload)
    }
    deleteStaff(payload: any){
        return this.api.put("/deletestaff",payload)
    }
}

