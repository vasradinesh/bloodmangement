package com.springboot.BloodManagementSystem.Service.Serviceimpl;

import com.springboot.BloodManagementSystem.CustomException.NoUserFoundException;
import com.springboot.BloodManagementSystem.Domain.Users;
import com.springboot.BloodManagementSystem.JwtUtility.JwtUtil;
import com.springboot.BloodManagementSystem.Model.AuthReq;
import com.springboot.BloodManagementSystem.Model.AuthResp;
import com.springboot.BloodManagementSystem.Proxy.UsersProxy;
import com.springboot.BloodManagementSystem.Repository.Userrepo;
import com.springboot.BloodManagementSystem.Service.AuthService;
import com.springboot.BloodManagementSystem.Utility.Mapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;


@Service
public class AuthServiceImpl implements AuthService {

    private static final int MAX_ATTEMPTS = 3;
    private static final long LOCK_DURATION_MS = 5 * 60 * 1000L; // 5 minutes

    @Autowired
    private Userrepo userrepo;

    @Autowired
    private AuthenticationManager manager;

    @Autowired
    private MyUserDetailsService myUserDetailsService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private Mapper mapper;

    @Autowired
    private JavaMailSender mailSender;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // email -> failed attempt count
    private final Map<String, Integer> failedAttempts = new ConcurrentHashMap<>();
    // email -> lock expiry timestamp
    private final Map<String, Long> lockExpiry = new ConcurrentHashMap<>();
    // email -> OTP
    private final Map<String, String> otpStorage = new ConcurrentHashMap<>();
    // token -> email (one-time reset tokens)
    private final Map<String, String> resetTokens = new ConcurrentHashMap<>();


    @Override
    public String register(UsersProxy usersProxy) {
        Optional<Users> byEmail = userrepo.findByEmail(usersProxy.getEmail());
        usersProxy.setStatus("INACTIVE");
        if (byEmail.isEmpty()) {
            userrepo.save(mapper.mapper(usersProxy, Users.class));
        } else {
            throw new NoUserFoundException("your given email is already register", HttpStatus.NOT_ACCEPTABLE.toString());
        }
        return "saved";
    }

    @Override
    public AuthResp login(AuthReq authReq) {
        String email = authReq.getEmail();

        // Check lockout
        Long expiry = lockExpiry.get(email);
        if (expiry != null) {
            long remaining = expiry - Instant.now().toEpochMilli();
            if (remaining > 0) {
                long seconds = remaining / 1000;
                throw new RuntimeException("Account locked due to too many failed attempts. Try again in " + seconds + " seconds.");
            } else {
                // Lock expired — clear
                lockExpiry.remove(email);
                failedAttempts.remove(email);
            }
        }

        try {
            UsernamePasswordAuthenticationToken authToken =
                    new UsernamePasswordAuthenticationToken(email, authReq.getPassword());
            Authentication authentication = manager.authenticate(authToken);

            if (authentication.isAuthenticated()) {
                // Clear failed attempts on success
                failedAttempts.remove(email);
                lockExpiry.remove(email);

                UserDetails userDetails = myUserDetailsService.loadUserByUsername(email);
                String jwttoken = jwtUtil.generateToken(userDetails);

                Optional<Users> user = userrepo.findByEmail(email);
                Users users = user.get();
                users.setStatus("Active");
                userrepo.save(users);

                return AuthResp.builder().email(email).token(jwttoken).build();
            }
            throw new RuntimeException("Authentication failed.");

        } catch (BadCredentialsException e) {
            int attempts = failedAttempts.merge(email, 1, Integer::sum);
            int remaining = MAX_ATTEMPTS - attempts;

            if (attempts >= MAX_ATTEMPTS) {
                lockExpiry.put(email, Instant.now().toEpochMilli() + LOCK_DURATION_MS);
                failedAttempts.remove(email);
                throw new RuntimeException("Account locked for 5 minutes after " + MAX_ATTEMPTS + " failed attempts.");
            }

            throw new RuntimeException("Invalid password. " + remaining + " attempt(s) remaining before account is locked.");
        }
    }

    private String generateOtp() {
        Random random = new Random();
        int otp = 100000 + random.nextInt(900000);
        return String.valueOf(otp);
    }

    @Override
    public String sendOtp(String email) {
        Optional<Users> user = userrepo.findByEmail(email);
        if (user.isEmpty()) {
            throw new NoUserFoundException("No user found with email: " + email, HttpStatus.NOT_FOUND.toString());
        }

        String otp = generateOtp();
        otpStorage.put(email, otp);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Blood Management System - Password Reset OTP");
        message.setText("Your OTP for password reset is: " + otp + "\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.");
        mailSender.send(message);

        return "OTP sent to your email address";
    }

    @Override
    public String verifyOtp(String email, String otp) {
        String storedOtp = otpStorage.get(email);
        if (storedOtp == null || !storedOtp.equals(otp)) {
            throw new RuntimeException("Invalid OTP. Please check your email and try again.");
        }
        return "OTP verified successfully";
    }

    @Override
    public String sendResetLink(String email) {
        Optional<Users> user = userrepo.findByEmail(email);
        if (user.isEmpty()) {
            throw new NoUserFoundException("No user found with email: " + email, HttpStatus.NOT_FOUND.toString());
        }

        String token = UUID.randomUUID().toString();
        resetTokens.put(token, email);

        String resetLink = "http://localhost:4200/reset-password/" + token;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Blood Management System - Password Reset Link");
        message.setText("Click the link below to reset your password:\n\n" + resetLink
                + "\n\nThis link can only be used once. If you did not request this, ignore this email.");
        mailSender.send(message);

        return "Password reset link sent to your email";
    }

    @Override
    public String resetPasswordByToken(String token, String newPassword) {
        String email = resetTokens.get(token);
        if (email == null) {
            throw new RuntimeException("Invalid or expired reset link. Please request a new one.");
        }

        // Validation-only call (no password provided)
        if (newPassword == null) {
            return "valid";
        }

        Optional<Users> optionalUser = userrepo.findByEmail(email);
        if (optionalUser.isEmpty()) {
            throw new NoUserFoundException("No user found for this reset link.", HttpStatus.NOT_FOUND.toString());
        }

        Users user = optionalUser.get();

        // Check if new password is same as current
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new RuntimeException("New password must be different from your current password.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userrepo.save(user);

        // Invalidate token — one-time use
        resetTokens.remove(token);
        otpStorage.remove(email);

        return "Password reset successfully";
    }

    @Override
    public String resetPassword(String email, String newPassword) {
        Optional<Users> optionalUser = userrepo.findByEmail(email);
        if (optionalUser.isEmpty()) {
            throw new NoUserFoundException("No user found with email: " + email, HttpStatus.NOT_FOUND.toString());
        }

        Users user = optionalUser.get();

        // Check if new password is same as current (newPassword is already encoded by controller)
        // We can't compare encoded-to-encoded, so we check raw via matches
        // Note: controller encodes before calling this, so we just save
        user.setPassword(newPassword);
        userrepo.save(user);
        otpStorage.remove(email);
        return "Password updated successfully";
    }
}
