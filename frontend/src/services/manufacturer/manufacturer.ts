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
    getmanufacturertypes(){
        return this.api.get("/gettypes")
    }
    getindustrytypes(){
        return this.api.get("/getindustrytypes")
    }
    getcapacityunits(){
        return this.api.get("/getcapacityunits")
    }
    getcountries(){
        return this.api.get("/getcountries")
    }
    getstates(countryId: number){
        return this.api.get(`/getstates?country_id=${countryId}`)
    }
    gettaxregistrationtypes(){
        return this.api.get("/gettaxregistrationtypes")
    }
    getbrandcategories(){
        return this.api.get("/getbrandcategories")
    }
    getbrandsubcategories(){
        return this.api.get('/getbrandsubcategories')
    }
    createmanufacturer(payload:any){
        return this.api.post("/createmanufacturer",payload)
    }
    updateManufacturer(payload:any){
        return this.api.put("/updatemanufacturer",payload)
    }
    deleteManufacturer(payload:any){
        return this.api.put("/deletemanufacturer",payload)
    }
    getallforapprovals(){
        return this.api.get("/getall")
    }
    manufacturerOnboarding(payload:any){
        return this.api.put("/onboarding",payload)
    }
}