import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn:'root'
})
export class ApiService{
    patch(arg0: string, arg1: {}): Observable<any> {
        throw new Error("Method not implemented.");
    }

    api="http://localhost:8000";

    constructor(private http:HttpClient){}

    get(url:string){
        return this.http.get(this.api+url);
    }

    post(url:string,data:any){
        return this.http.post(this.api+url,data);
    }

    put(url:string,data:any){
        return this.http.put(this.api+url,data);
    }

    delete(url:string){
        return this.http.delete(this.api+url);
    }

}