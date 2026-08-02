import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";
import { TitleStrategy } from "@angular/router";

@Injectable({
    providedIn: 'root'
})
export class UserService {
    constructor(private api: ApiService) {}


    getUsers(role_id: number) {
        return this.api.get(`/users/${role_id}`);
    }

    getUserById(userId: number) {
        return this.api.get(`/users/${userId}`);
    }

    createUser(userData: any) {
        return this.api.post("/cu", userData);
    }

    updateUser(userData: any) {
        return this.api.put(`/uu`, userData);
    }

    deleteUser(payload: any) {
        return this.api.put(`/du`,payload);
    }

    toggleUserStatus(payload: any) {
        return this.api.put("/toggle",payload)
    }

    resetPassword(userId: number) {
        return this.api.post(`/users/${userId}/reset-password`, {});
    }
    genuniqueemployeecode(){
        return this.api.get("/genuc")
    }
    getdepartments(){
        return this.api.get("/getd")
    }
    getdesignations(){
        return this.api.get("/getdesignations")
    }
    getreportinguser(userid: number) {
        return this.api.get(`/getuserbyid/${userid}`);
    }
}