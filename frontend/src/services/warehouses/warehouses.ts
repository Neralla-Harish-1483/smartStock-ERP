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
    getallstoremanagers(){
        return this.api.get("/sm")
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

    getSuppliers(){
        return this.api.get(`/getsuppliers`);
    }

    getSupplierDetails(supplierId: number) {
        return this.api.get(`/supplier/${supplierId}`);
    }

   
    createSupplier(payload: any) {
        return this.api.post('/createsupplier', payload);
    }

   
    updateSupplier(payload: any) {
        return this.api.put('/updatesupplier', payload);
    }

  
    deleteSupplier(supplierId: number){
        return this.api.delete(`/deletesupplier/${supplierId}`);
    }

   
    toggleSupplierStatus(payload: any) {
        return this.api.put('/togglesupplierstatus', payload);
    }
    getSupplierRequests(userid: number) {
        return this.api.get(`/supplierrequests/${userid}`);
    }
    getSupplierRequestDetails(requestId: number) {
        return this.api.get(`/supplierrequest/${requestId}`);
    }
    createSupplierRequest(payload: any) {
        return this.api.post('/request', payload);
    }
    updateSupplierRequest(payload: any) {
        return this.api.put('/updatesupplierrequest', payload);
    }
    deleteSupplierRequest(requestId: number) {
        return this.api.delete(`/deletesupplierrequest/${requestId}`);
    }
    generateSupplierCode(){
        return this.api.get('/generatesuppliercode');
    }

    getSupplierProducts(supplierId: number){
        return this.api.get(`/supplierproducts/${supplierId}`);
    }
    addSupplierProduct(payload: any) {
        return this.api.post('/addsupplierproduct', payload);
    }
    updateSupplierProduct(payload: any){
        return this.api.put('/updatesupplierproduct', payload);
    }
    removeSupplierProduct(supplierProductId: number) {
        return this.api.delete(`/removesupplierproduct/${supplierProductId}`);
    }
    getWarehouseSuppliers(warehouseId: number) {
        return this.api.get(`/warehousesuppliers/${warehouseId}`);
    }

    mapSupplierToWarehouse(payload: any) {
        return this.api.post('/mapsuppliertowarehouse', payload);
    }

    removeWarehouseSupplier(mappingId: number) {
        return this.api.delete(`/removewarehousesupplier/${mappingId}`);
    }
    
    getWarehouseStores(warehouseId: number) {
        return this.api.get(`/warehousestores/${warehouseId}`);
    }
    getwarehousesforapprovals(){
        return this.api.get("/getwhapprovals")
    }
}

