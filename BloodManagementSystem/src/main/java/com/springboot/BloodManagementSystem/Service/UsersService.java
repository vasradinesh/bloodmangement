package com.springboot.BloodManagementSystem.Service;

import com.springboot.BloodManagementSystem.Model.PageResponse;
import com.springboot.BloodManagementSystem.Proxy.DonorDetailsProxy;
import com.springboot.BloodManagementSystem.Proxy.HospitalProxy;
import com.springboot.BloodManagementSystem.Proxy.UsersProxy;

import java.util.List;

public interface UsersService {

    List<DonorDetailsProxy> searchBloodGroup(String bloodgroup);

    PageResponse<DonorDetailsProxy> searchBloodGroupPaged(String bloodgroup, int page, int size);

    List<DonorDetailsProxy> searchDonors();

    PageResponse<DonorDetailsProxy> searchDonorsPaged(int page, int size);

    List<HospitalProxy> getAllHospital();

    PageResponse<HospitalProxy> getAllHospitalPaged(int page, int size);

    String updateUserByEmail(String email, UsersProxy usersProxy);

    List<DonorDetailsProxy> searchDonorsByCity(String city);

    PageResponse<DonorDetailsProxy> searchDonorsByCityPaged(String city, int page, int size);

}
