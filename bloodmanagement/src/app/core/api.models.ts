export interface AuthReq {
  email: string;
  password: string;
}

export interface AuthResp {
  token?: string;
  jwtToken?: string;
  accessToken?: string;
  authToken?: string;
  message?: string;
  role?: string;
  email?: string;
}

export interface OtpVerificationReq {
  email: string;
  otp: string;
}

export interface ResetPasswordReq {
  email: string;
  newPassword: string;
}

export interface UsersProxy {
  id?: number;
  name: string;
  email: string;
  password?: string;
  role: string;
  phone: string;
  status: string;
}

export interface DonorDetailsProxy {
  id?: number;
  bloodGroup: string;
  age: number;
  gender: string;
  city: string;
  lastDonationDate?: string | null;
  available: string;
  user?: UsersProxy;
}

export interface DonationProxy {
  id?: number;
  donationDate?: string;
  quantity: number;
  remarks?: string;
  donorDetails?: { id?: number; bloodGroup?: string; city?: string; user?: UsersProxy };
}

export interface BloodStockProxy {
  id?: number;
  bloodGroup: string;
  unitsAvailable: number;
  lastUpdated?: string | null;
}

export interface HospitalProxy {
  id?: number;
  hospitalName: string;
  address: string;
  contactNumber: string;
  licenseNumber: string;
  users?: UsersProxy;
}

export interface BloodRequestProxy {
  id?: number;
  bloodGroup: string;
  quantity: number;
  requestDate?: string;
  status?: string;
  hospital?: Partial<HospitalProxy> & { id?: number };
}

export interface BloodRequestHistory {
  id?: number;
  bloodGroup: string;
  quantity: number;
  requestDate: string;
  status: string;
  hospital?: HospitalProxy;
}

export interface DonationHistory {
  id?: number;
  donationDate: string;
  quantity: number;
  remarks: string;
  donorDetails?: DonorDetailsProxy;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
