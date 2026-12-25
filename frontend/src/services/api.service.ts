import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, defer, throwError } from 'rxjs';

declare global {
    interface Window {
        __SMARTSTOCK_API_URL__?: string;
    }
}

@Injectable({
  providedIn:'root'
})
export class ApiService{
    private get apiBaseUrl(): string {
        const configuredUrl = window.__SMARTSTOCK_API_URL__?.trim();
        if (configuredUrl) return configuredUrl.replace(/\/$/, '');
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            return 'http://localhost:8000';
        }
        return '';
    }

    // A few services use this base URL to form direct HttpClient URLs.
    get api(): string {
        return this.apiBaseUrl;
    }

    private request<T>(method: () => Observable<T>): Observable<T> {
        return defer(() => {
            if (!this.apiBaseUrl) {
                return throwError(() => new Error('The public API URL is not configured.'));
            }
            return method();
        });
    }

    constructor(private http:HttpClient){}

    get<T = Object>(url:string): Observable<T> {
        return this.request(() => this.http.get<T>(this.apiBaseUrl + url));
    }

    post<T = Object>(url:string,data:any): Observable<T> {
        return this.request(() => this.http.post<T>(this.apiBaseUrl + url,data));
    }

    put<T = Object>(url:string,data:any): Observable<T> {
        return this.request(() => this.http.put<T>(this.apiBaseUrl + url,data));
    }

    patch<T = Object>(url:string,data:any): Observable<T> {
        return this.request(() => this.http.patch<T>(this.apiBaseUrl + url,data));
    }

    delete<T = Object>(url:string): Observable<T> {
        return this.request(() => this.http.delete<T>(this.apiBaseUrl + url));
    }

}
