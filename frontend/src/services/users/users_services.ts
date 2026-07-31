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
        return this.api.post("/users", userData);
    }

    updateUser(userId: number, userData: any) {
        return this.api.put(`/users/${userId}`, userData);
    }

    deleteUser(userId: number) {
        return this.api.delete(`/users/${userId}`);
    }

    toggleUserStatus(userId: number) {
        return this.api.patch(`/users/${userId}/toggle-status`, {});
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
}