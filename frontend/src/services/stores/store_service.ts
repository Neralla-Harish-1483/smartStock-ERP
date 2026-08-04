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

    getStoreDetails(){
        return this.api.get(`/getallstores`)
    }

    generatedStoreCode(){
        return this.api.get("/getsc")
    }
    storeTypes(){
        return this.api.get("/getst")
    }
    deletestore(store_id: number){
        return this.api.post("/dstore",{store_id})
    }
    storerequest(){
        return this.api.get("/getallstorerequests")
    }
    submitStoreRequest(payload: any){
        return this.api.post("/createrequest",payload)
    }
}