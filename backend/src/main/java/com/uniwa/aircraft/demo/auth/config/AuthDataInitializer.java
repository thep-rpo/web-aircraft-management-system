package com.uniwa.aircraft.demo.auth.config;
/*
 * Each BCrypt hash encodes three parts inside that 60-character string:$2a$10$:
 *  The BCrypt algorithm version ($2a$) and cost factor (10 = $2^{10}$ hashing rounds).
 *  Next 22 characters (e.g., fMw1y96Zp5k6Psv0GULYMO vs. CDZaLkDtOgNBIGKSNEbkgO): 
 *  	A random cryptographic salt generated uniquely for each user when passwordEncoder.encode("password") ran.
 *  Last 31 characters: The resulting hash of salt + "password"
 */
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.uniwa.aircraft.demo.auth.repository.UserRepository;

import java.util.List;
//Set password password (DANGER KEEP IN MIND)
//ADDED this file for troubleshooting problems with a swagger test of the post
@Component
public class AuthDataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthDataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        List<String> defaultUsers = List.of(
                "sysadmin",
                "admin_procurement",
                "admin_engineer",
                "admin_commander"
        );

        for (String username : defaultUsers) {
            userRepository.findByUsername(username).ifPresent(user -> {
                if (!passwordEncoder.matches("password", user.getPasswordHash())) {
                    user.setPasswordHash(passwordEncoder.encode("password"));
                    userRepository.save(user);
                }
            });
        }
    }
}