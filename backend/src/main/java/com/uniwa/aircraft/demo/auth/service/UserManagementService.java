package com.uniwa.aircraft.demo.auth.service;

import com.uniwa.aircraft.demo.auth.dto.CreateUserRequest;
import com.uniwa.aircraft.demo.auth.dto.UserResponse;
import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.entity.RoleName;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.RoleRepository;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserManagementService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserManagementService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getVisibleUsers(String currentUsername) {
        User actor = getAuthenticatedAdmin(currentUsername);

        List<User> users;
        if (actor.isSystemAdmin()) {
            users = userRepository.findAll();
        } else {
            // Role Admin: βλέπει μόνο τους χρήστες του δικού του ρόλου
            users = userRepository.findAllByRoleId(actor.getRole().getId());
        }

        return users.stream()
                .map(UserResponse::fromEntity)
                .toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request, String currentUsername) {
        User actor = getAuthenticatedAdmin(currentUsername);

        String trimmedUsername = request.getUsername().trim();
        if (userRepository.existsByUsername(trimmedUsername)) {
            throw new IllegalStateException("Username '" + trimmedUsername + "' is already taken.");
        }

        User newUser = new User();
        newUser.setUsername(trimmedUsername);
        newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        newUser.setMustChangePassword(true);

        if (actor.isSystemAdmin()) {
            applySystemAdminRules(request, newUser);
        } else {
            applyRoleAdminRules(request, actor, newUser);
        }

        User saved = userRepository.save(newUser);
        return UserResponse.fromEntity(saved);
    }

    private void applySystemAdminRules(CreateUserRequest request, User newUser) {
        if (request.isSystemAdmin()) {
            if (request.getRoleCode() != null && !request.getRoleCode().isBlank()) {
                throw new IllegalArgumentException("System Admin cannot be assigned a domain role.");
            }
            if (request.isRoleAdmin()) {
                throw new IllegalArgumentException("System Admin cannot also be marked as Role Admin.");
            }
            newUser.setSystemAdmin(true);
            newUser.setRoleAdmin(false);
            newUser.setRole(null);
            return;
        }

        if (request.getRoleCode() == null || request.getRoleCode().isBlank()) {
            throw new IllegalArgumentException("Role code is required for non-system-admin users.");
        }

        Role role = resolveRole(request.getRoleCode());
        newUser.setSystemAdmin(false);
        newUser.setRoleAdmin(request.isRoleAdmin());
        newUser.setRole(role);
    }

    private void applyRoleAdminRules(CreateUserRequest request, User actor, User newUser) {
        if (request.isSystemAdmin()) {
            throw new AccessDeniedException("Role Admins cannot create System Administrators.");
        }
        if (request.isRoleAdmin()) {
            throw new AccessDeniedException("Role Admins cannot grant Role Admin privileges.");
        }

        Role actorRole = actor.getRole();
        if (actorRole == null) {
            throw new IllegalStateException("Role Admin has no assigned role.");
        }

        // Αν δόθηκε roleCode, πρέπει να ταυτίζεται υποχρεωτικά με τον ρόλο του Role Admin
        if (request.getRoleCode() != null && !request.getRoleCode().isBlank()) {
            if (!actorRole.getCode().name().equals(request.getRoleCode().trim())) {
                throw new AccessDeniedException("Role Admins can only create users within their own role (" + actorRole.getCode() + ").");
            }
        }

        newUser.setSystemAdmin(false);
        newUser.setRoleAdmin(false);
        newUser.setRole(actorRole);
    }

    private Role resolveRole(String roleCodeStr) {
        RoleName roleName;
        try {
            roleName = RoleName.valueOf(roleCodeStr.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid role code: " + roleCodeStr);
        }

        return roleRepository.findByCode(roleName)
                .orElseThrow(() -> new IllegalArgumentException("Role not found: " + roleCodeStr));
    }

    private User getAuthenticatedAdmin(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new AccessDeniedException("Authenticated user not found."));

        if (!user.isSystemAdmin() && !user.isRoleAdmin()) {
            throw new AccessDeniedException("Only System Admins or Role Admins can manage users.");
        }
        return user;
    }
}