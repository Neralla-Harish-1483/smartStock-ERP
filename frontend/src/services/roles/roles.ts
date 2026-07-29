import { Injectable } from "@angular/core";
import {ApiService} from "../api.service"
import { HttpClient } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})

export class RolesServices{
    constructor(private api:ApiService){}
    loadAllRoles(){
        return this.api.get("/allr")
    }
}