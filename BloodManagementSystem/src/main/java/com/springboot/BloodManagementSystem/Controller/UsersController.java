package com.springboot.BloodManagementSystem.Controller;


import com.springboot.BloodManagementSystem.Model.PageResponse;
import com.springboot.BloodManagementSystem.Proxy.DonorDetailsProxy;
import com.springboot.BloodManagementSystem.Proxy.HospitalProxy;
import com.springboot.BloodManagementSystem.Proxy.UsersProxy;
import com.springboot.BloodManagementSystem.Service.UsersService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/user")
public class UsersController {

    @Autowired
    private UsersService usersService;

    @GetMapping("/search/blood/{bloodgroup}")
    public ResponseEntity<List<DonorDetailsProxy>> searchBloodGroup(@PathVariable String bloodgroup){
        return new ResponseEntity<>(usersService.searchBloodGroup(bloodgroup), HttpStatus.OK);
    }

    @GetMapping("/search/blood/{bloodgroup}/paged")
    public ResponseEntity<PageResponse<DonorDetailsProxy>> searchBloodGroupPaged(
            @PathVariable String bloodgroup,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size){
        return new ResponseEntity<>(usersService.searchBloodGroupPaged(bloodgroup, page, size), HttpStatus.OK);
    }

    @GetMapping("/search/donors")
    public ResponseEntity<List<DonorDetailsProxy>> searchDonors(){
        return new ResponseEntity<>(usersService.searchDonors(),HttpStatus.OK);
    }

    @GetMapping("/search/donors/paged")
    public ResponseEntity<PageResponse<DonorDetailsProxy>> searchDonorsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size){
        return new ResponseEntity<>(usersService.searchDonorsPaged(page, size), HttpStatus.OK);
    }

    @GetMapping("hospitals")
    public ResponseEntity<List<HospitalProxy>> getHospitals(){
        return new ResponseEntity<>(usersService.getAllHospital(),HttpStatus.OK);
    }

    @GetMapping("hospitals/paged")
    public ResponseEntity<PageResponse<HospitalProxy>> getHospitalsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size){
        return new ResponseEntity<>(usersService.getAllHospitalPaged(page, size), HttpStatus.OK);
    }

    @GetMapping("search-donor-by-city/{city}")
    public ResponseEntity<List<DonorDetailsProxy>> searchDonorsByCity(@PathVariable String city){
        return new ResponseEntity<>(usersService.searchDonorsByCity(city),HttpStatus.OK);
    }

    @GetMapping("search-donor-by-city/{city}/paged")
    public ResponseEntity<PageResponse<DonorDetailsProxy>> searchDonorsByCityPaged(
            @PathVariable String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size){
        return new ResponseEntity<>(usersService.searchDonorsByCityPaged(city, page, size), HttpStatus.OK);
    }

}
