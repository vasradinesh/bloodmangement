package com.springboot.BloodManagementSystem.Controller;

import com.springboot.BloodManagementSystem.Model.AuthReq;
import com.springboot.BloodManagementSystem.Model.AuthResp;
import com.springboot.BloodManagementSystem.Model.OtpVerificationReq;
import com.springboot.BloodManagementSystem.Model.ResetPasswordReq;
import com.springboot.BloodManagementSystem.Proxy.UsersProxy;
import com.springboot.BloodManagementSystem.Repository.Userrepo;
import com.springboot.BloodManagementSystem.Service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Userrepo userrepo;

    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody UsersProxy usersProxy) {
        usersProxy.setPassword(passwordEncoder.encode(usersProxy.getPassword()));
        return new ResponseEntity<>(authService.register(usersProxy), HttpStatus.OK);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResp> login(@Valid @RequestBody AuthReq authReq) {
        return new ResponseEntity<>(authService.login(authReq), HttpStatus.OK);
    }

    /** OTP-based forgot password (step 1) */
    @GetMapping("/forget-password/{email}")
    public ResponseEntity<String> forgetPassword(@PathVariable String email) {
        return new ResponseEntity<>(authService.sendOtp(email), HttpStatus.OK);
    }

    @PostMapping("/verifyotp")
    public ResponseEntity<String> verifyOtp(@Valid @RequestBody OtpVerificationReq req) {
        return new ResponseEntity<>(authService.verifyOtp(req.getEmail(), req.getOtp()), HttpStatus.OK);
    }

    /** OTP-based reset — checks same password before saving */
    @PostMapping("/resetPassword")
    public ResponseEntity<String> resetPassword(@Valid @RequestBody ResetPasswordReq req) {
        // Check same password BEFORE encoding
        userrepo.findByEmail(req.getEmail()).ifPresent(user -> {
            if (passwordEncoder.matches(req.getNewPassword(), user.getPassword())) {
                throw new RuntimeException("New password must be different from your current password.");
            }
        });
        req.setNewPassword(passwordEncoder.encode(req.getNewPassword()));
        return new ResponseEntity<>(authService.resetPassword(req.getEmail(), req.getNewPassword()), HttpStatus.OK);
    }

    /** Send one-time reset link via email */
    @GetMapping("/send-reset-link/{email}")
    public ResponseEntity<String> sendResetLink(@PathVariable String email) {
        return new ResponseEntity<>(authService.sendResetLink(email), HttpStatus.OK);
    }

    /** Validate token (check if still valid) */
    @GetMapping("/validate-reset-token/{token}")
    public ResponseEntity<String> validateToken(@PathVariable String token) {
        // Delegate to service — throws if invalid
        authService.resetPasswordByToken(token, null);
        return new ResponseEntity<>("valid", HttpStatus.OK);
    }

    /** Reset password using one-time token */
    @PostMapping("/reset-by-token")
    public ResponseEntity<String> resetByToken(@RequestBody Map<String, String> body) {
        String token = body.get("token");
        String newPassword = body.get("newPassword");
        return new ResponseEntity<>(authService.resetPasswordByToken(token, newPassword), HttpStatus.OK);
    }
}
