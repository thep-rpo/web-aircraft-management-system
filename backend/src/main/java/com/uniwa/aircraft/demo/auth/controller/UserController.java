package com.uniwa.aircraft.demo.auth.controller;

import com.uniwa.aircraft.demo.auth.dto.CreateUserRequest;
import com.uniwa.aircraft.demo.auth.dto.UserResponse;
import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.repository.RoleRepository;
import com.uniwa.aircraft.demo.auth.service.UserManagementService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserManagementService userManagementService;
    private final RoleRepository roleRepository;

    public UserController(UserManagementService userManagementService, RoleRepository roleRepository) {
        this.userManagementService = userManagementService;
        this.roleRepository = roleRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'ADMIN')") // hasAnyAuthority checks for the exact authority string
    public ResponseEntity<List<UserResponse>> getUsers(Authentication authentication) {
        List<UserResponse> users = userManagementService.getVisibleUsers(authentication.getName());
        return ResponseEntity.ok(users);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'ADMIN')") // hasAnyAuthority checks for the exact authority string
    public ResponseEntity<?> createUser(
            @Valid @RequestBody CreateUserRequest request,
            Authentication authentication) {
        try {
            UserResponse created = userManagementService.createUser(request, authentication.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // Βοηθητικό endpoint για να γεμίζει δυναμικά το dropdown ρόλων στο React UI
    @GetMapping("/roles")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN', 'ADMIN')") // hasAnyAuthority checks for the exact authority string
    public ResponseEntity<List<Role>> getAvailableRoles() {
        return ResponseEntity.ok(roleRepository.findAll());
    }
}