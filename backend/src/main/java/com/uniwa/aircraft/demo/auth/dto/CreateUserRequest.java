package com.uniwa.aircraft.demo.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class CreateUserRequest {

    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
    private String username;

    @NotBlank(message = "Temporary password is required")
    @Pattern(
            regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s])[\\x21-\\x7E]{8,100}$",
            message = "Password must be 8-100 Latin characters with uppercase, lowercase, digit, and special symbol"
    )
    private String password;

    // Code του ρόλου (π.χ. "PROCUREMENT_OFFICER"). Null αν δημιουργείται System Admin.
    private String roleCode;

    private boolean roleAdmin = false;

    private boolean systemAdmin = false;

    public CreateUserRequest() {}

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRoleCode() { return roleCode; }
    public void setRoleCode(String roleCode) { this.roleCode = roleCode; }

    public boolean isRoleAdmin() { return roleAdmin; }
    public void setRoleAdmin(boolean roleAdmin) { this.roleAdmin = roleAdmin; }

    public boolean isSystemAdmin() { return systemAdmin; }
    public void setSystemAdmin(boolean systemAdmin) { this.systemAdmin = systemAdmin; }
}