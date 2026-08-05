import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";
import { HttpClient } from "@angular/common/http";
@Injectable({
    providedIn: 'root'
})
export class OnboardingService{
    constructor(private api:ApiService){}

    onboardingRequest(){
        return this.api.get("/onboardreq")
    }
}