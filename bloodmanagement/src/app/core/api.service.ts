import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AuthReq,
  AuthResp,
  BloodRequestHistory,
  BloodRequestProxy,
  BloodStockProxy,
  DonationHistory,
  DonationProxy,
  DonorDetailsProxy,
  HospitalProxy,
  OtpVerificationReq,
  PageResponse,
  ResetPasswordReq,
  UsersProxy
} from './api.models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  login(payload: AuthReq): Observable<AuthResp> {
    return this.http.post<AuthResp>(`${this.baseUrl}/auth/login`, payload);
  }

  register(payload: UsersProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/auth/register`, payload, { responseType: 'text' });
  }

  sendResetLink(email: string): Observable<string> {
    return this.http.get(`${this.baseUrl}/auth/send-reset-link/${encodeURIComponent(email)}`, { responseType: 'text' });
  }

  validateResetToken(token: string): Observable<string> {
    return this.http.get(`${this.baseUrl}/auth/validate-reset-token/${token}`, { responseType: 'text' });
  }

  resetPasswordByToken(token: string, newPassword: string): Observable<string> {
    return this.http.post(`${this.baseUrl}/auth/reset-by-token`, { token, newPassword }, { responseType: 'text' });
  }

  sendForgotPassword(email: string): Observable<string> {
    return this.http.get(`${this.baseUrl}/auth/forget-password/${encodeURIComponent(email)}`, {
      responseType: 'text'
    });
  }

  verifyOtp(payload: OtpVerificationReq): Observable<string> {
    return this.http.post(`${this.baseUrl}/auth/verifyotp`, payload, { responseType: 'text' });
  }

  resetPassword(payload: ResetPasswordReq): Observable<string> {
    return this.http.post(`${this.baseUrl}/auth/resetPassword`, payload, { responseType: 'text' });
  }

  getUsers(): Observable<UsersProxy[]> {
    return this.http.get<UsersProxy[]>(`${this.baseUrl}/admin/users`);
  }

  getUsersPaged(page: number, size: number): Observable<PageResponse<UsersProxy>> {
    return this.http.get<PageResponse<UsersProxy>>(`${this.baseUrl}/admin/users/paged?page=${page}&size=${size}`);
  }

  getUserByEmail(email: string): Observable<UsersProxy> {
    return this.http.get<UsersProxy>(`${this.baseUrl}/admin/getUserByEmail/${encodeURIComponent(email)}`);
  }

  approveDonor(id: number): Observable<string> {
    return this.http.get(`${this.baseUrl}/admin/donor/${id}/approve`, { responseType: 'text' });
  }

  addBloodStock(payload: BloodStockProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/admin/blood-stock/add`, payload, { responseType: 'text' });
  }

  approveBloodRequest(id: number): Observable<string> {
    return this.http.get(`${this.baseUrl}/admin/bloodrequest/approve/${id}`, { responseType: 'text' });
  }

  downloadBloodStockReport(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/admin/bloodstockreport/download`, { responseType: 'blob' });
  }

  downloadBloodRequestReport(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/admin/blood/requestdata/download`, { responseType: 'blob' });
  }

  updateUserByEmail(email: string, payload: UsersProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/admin/update-user-by-email/${encodeURIComponent(email)}`, payload, {
      responseType: 'text'
    });
  }

  deleteUser(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/admin/users/${id}`, { responseType: 'text' });
  }

  getAllDonations(): Observable<DonationProxy[]> {
    return this.http.get<DonationProxy[]>(`${this.baseUrl}/admin/donations`);
  }

  getAllBloodRequests(): Observable<BloodRequestProxy[]> {
    return this.http.get<BloodRequestProxy[]>(`${this.baseUrl}/admin/blood-requests`);
  }

  getDonorProfileByEmail(email: string): Observable<DonorDetailsProxy> {
    return this.http.get<DonorDetailsProxy>(`${this.baseUrl}/donor/profile/${encodeURIComponent(email)}`);
  }

  donateByEmail(email: string, quantity: number): Observable<string> {
    return this.http.post(`${this.baseUrl}/donor/donate-by-email`, { email, quantity }, { responseType: 'text' });
  }

  getDonorById(id: number): Observable<DonorDetailsProxy> {
    return this.http.get<DonorDetailsProxy>(`${this.baseUrl}/donor/get-donor-by-id/${id}`);
  }

  saveOrUpdateDonor(payload: DonorDetailsProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/donor/save-or-update-donor`, payload, { responseType: 'text' });
  }

  getDonorHistory(): Observable<DonationHistory[]> {
    return this.http.get<DonationHistory[]>(`${this.baseUrl}/donor/get-donor-history`);
  }

  donateBlood(payload: DonationProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/donor/donate`, payload, { responseType: 'text' });
  }

  saveHospital(payload: HospitalProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/hospital/save-hospital`, payload, { responseType: 'text' });
  }

  createBloodRequest(payload: BloodRequestProxy): Observable<string> {
    return this.http.post(`${this.baseUrl}/hospital/request`, payload, { responseType: 'text' });
  }

  getBloodRequestHistory(): Observable<BloodRequestHistory[]> {
    return this.http.get<BloodRequestHistory[]>(`${this.baseUrl}/hospital/bloodrequest/history`);
  }

  searchBloodGroup(bloodGroup: string): Observable<DonorDetailsProxy[]> {
    return this.http.get<DonorDetailsProxy[]>(`${this.baseUrl}/user/search/blood/${encodeURIComponent(bloodGroup)}`);
  }

  searchBloodGroupPaged(bloodGroup: string, page: number, size: number): Observable<PageResponse<DonorDetailsProxy>> {
    return this.http.get<PageResponse<DonorDetailsProxy>>(
      `${this.baseUrl}/user/search/blood/${encodeURIComponent(bloodGroup)}/paged?page=${page}&size=${size}`
    );
  }

  searchDonors(): Observable<DonorDetailsProxy[]> {
    return this.http.get<DonorDetailsProxy[]>(`${this.baseUrl}/user/search/donors`);
  }

  searchDonorsPaged(page: number, size: number): Observable<PageResponse<DonorDetailsProxy>> {
    return this.http.get<PageResponse<DonorDetailsProxy>>(`${this.baseUrl}/user/search/donors/paged?page=${page}&size=${size}`);
  }

  getHospitals(): Observable<HospitalProxy[]> {
    return this.http.get<HospitalProxy[]>(`${this.baseUrl}/user/hospitals`);
  }

  getHospitalsPaged(page: number, size: number): Observable<PageResponse<HospitalProxy>> {
    return this.http.get<PageResponse<HospitalProxy>>(`${this.baseUrl}/user/hospitals/paged?page=${page}&size=${size}`);
  }

  searchDonorsByCity(city: string): Observable<DonorDetailsProxy[]> {
    return this.http.get<DonorDetailsProxy[]>(`${this.baseUrl}/user/search-donor-by-city/${encodeURIComponent(city)}`);
  }

  searchDonorsByCityPaged(city: string, page: number, size: number): Observable<PageResponse<DonorDetailsProxy>> {
    return this.http.get<PageResponse<DonorDetailsProxy>>(
      `${this.baseUrl}/user/search-donor-by-city/${encodeURIComponent(city)}/paged?page=${page}&size=${size}`
    );
  }
}
