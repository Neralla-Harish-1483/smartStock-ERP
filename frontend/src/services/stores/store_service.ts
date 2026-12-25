import {Injectable} from '@angular/core';
import {ApiService} from "../api.service"
import { HttpClient } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})
export class StoreService{
    constructor(private api:ApiService,private http:HttpClient){}

    createStore(data:any){
        return this.api.post("/createstore",data);
    }

    getStoreDetails(userid: number){
        return this.api.get(`/getallstores/${userid}`)
    }

    generatedStoreCode(){
        return this.api.get("/getsc")
    }
    storeTypes(){
        return this.api.get("/getst")
    }
    deletestore(store_id: number, modified_by: number | null = null){
        return this.api.post("/dstore",{store_id, modified_by})
    }
    storerequest(userid: any){
        return this.api.get(`/getallstorerequests/${userid}`)
    }
    submitStoreRequest(payload: any){
        return this.api.post("/createrequest",payload)
    }
    getstoretypes(){
        return this.api.get("/getst")
    }
    getbusinesstypes(){
        return this.api.get("/getbt")
    }
    getpaymentoptions(){
        return this.api.get("/getpo")
    }
    updateStore(store_id: number, data: any) {
    return this.api.post(`/updatestore`, { store_id, ...data });
    }
}