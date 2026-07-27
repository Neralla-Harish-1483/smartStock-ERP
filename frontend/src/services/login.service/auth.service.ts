import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";

@Injectable({
providedIn:'root'
})
export class AuthService{

constructor(private api:ApiService){}

checkEmail(data:any){
    return this.api.post("/check-email",data);
}

login(data:any){
    return this.api.post("/login",data);
}

resetPassword(data:any){
    return this.api.post('/resetPassword',data)
}

logout(data:any){
    return this.api.post("/logout",data);
}

}