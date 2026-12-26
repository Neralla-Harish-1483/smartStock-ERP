import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

declare global {
    interface Window {
        __BIZVERSE_API_URL__?: string;
        __SMARTSTOCK_API_URL__?: string;
    }
}

@Injectable({
  providedIn:'root'
})
export class ApiService{
    patch(arg0: string, arg1: {}): Observable<any> {
        throw new Error("Method not implemented.");
    }

    api = window.__BIZVERSE_API_URL__ || window.__SMARTSTOCK_API_URL__ || 'http://localhost:8000';

    constructor(private http:HttpClient){}

    get<T = Object>(url:string): Observable<T> {
        return this.http.get<T>(this.api+url);
    }

    post<T = Object>(url:string,data:any): Observable<T> {
        return this.http.post<T>(this.api+url,data);
    }

    put<T = Object>(url:string,data:any): Observable<T> {
        return this.http.put<T>(this.api+url,data);
    }

    delete<T = Object>(url:string): Observable<T> {
        return this.http.delete<T>(this.api+url);
    }

}
