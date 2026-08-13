import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";

@Injectable({
    providedIn: 'root'
})

export class ManufacturerServices{
    constructor(private api: ApiService){}

    getallmanu(){
        return this.api.get("/getmanu")
    }
    
    getdetailsbyid(manufacturer_id: number){
        return this.api.get(`/getby/${manufacturer_id}`)
    }
}