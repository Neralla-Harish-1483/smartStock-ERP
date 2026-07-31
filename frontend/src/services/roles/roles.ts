import { Injectable } from "@angular/core";
import {ApiService} from "../api.service"
import { HttpClient } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})

export class RolesServices{
    constructor(private api:ApiService){}
    loadAllRoles(payload: any){
        return this.api.get(`/allr/${payload}`)
    }
    createRole(payload:any){
        return this.api.post("/addr",payload)
    }
    deleteRole(payload: any){
        return this.api.post("/delr",payload)
    }
    roleActiveUpdate(payload: any){
        return this.api.post("/ru",payload)
    }
    updateRole(payload: any){
        return this.api.post('/ur',payload)
    }
    getActiveRoles(){
        return this.api.get("/getactiveroles")
    }
}