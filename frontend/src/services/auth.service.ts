import { Injectable, signal } from '@angular/core';
import {jwtDecode} from 'jwt-decode';
import {CurrentUser} from '../interfaces/currentUser'

// @Injectable({
//   providedIn: 'root'
// })
// export class GetLoginFromTokenService {

//   currentUser = signal<any>(null);

//   constructor() {
//     const token = localStorage.getItem('token');

//     if (token) {
//       this.currentUser.set(jwtDecode(token));
//     }
//   }
// }

@Injectable({
  providedIn: 'root'
})
export class GetLoginFromTokenService {

  currentUser = signal<CurrentUser | null>(null);

  constructor() {
    this.loadCurrentUser();
  }

  loadCurrentUser() {
    const token = localStorage.getItem('token');

    if (token) {
      this.currentUser.set(jwtDecode<CurrentUser>(token));
    } else {
      this.currentUser.set(null);
    }
  }

  login(token: string) {
    localStorage.setItem('token', token);
    this.loadCurrentUser();
  }

  logout() {
    localStorage.removeItem('token');
    this.currentUser.set(null);
  }
}