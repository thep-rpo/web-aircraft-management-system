package com.uniwa.aircraft.demo.auth.dto;

import java.time.LocalDateTime;

import com.uniwa.aircraft.demo.auth.entity.User;

public class UserResponse {

    private Long id;
    private String username;
    private String roleCode;
    private String roleName;
    private boolean roleAdmin;
    private boolean systemAdmin;
    private boolean mustChangePassword;
    private boolean locked;
    private LocalDateTime createdAt;

    public UserResponse() {}

    public static UserResponse fromEntity(User user) {
        UserResponse dto = new UserResponse();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        if (user.getRole() != null) {
            dto.setRoleCode(user.getRole().getCode().name());
            dto.setRoleName(user.getRole().getName());
        }
        dto.setRoleAdmin(user.isRoleAdmin());
        dto.setSystemAdmin(user.isSystemAdmin());
        dto.setMustChangePassword(user.isMustChangePassword());
        dto.setLocked(user.isLocked());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getRoleCode() { return roleCode; }
    public void setRoleCode(String roleCode) { this.roleCode = roleCode; }

    public String getRoleName() { return roleName; }
    public void setRoleName(String roleName) { this.roleName = roleName; }

    public boolean isRoleAdmin() { return roleAdmin; }
    public void setRoleAdmin(boolean roleAdmin) { this.roleAdmin = roleAdmin; }

    public boolean isSystemAdmin() { return systemAdmin; }
    public void setSystemAdmin(boolean systemAdmin) { this.systemAdmin = systemAdmin; }

    public boolean isMustChangePassword() { return mustChangePassword; }
    public void setMustChangePassword(boolean mustChangePassword) { this.mustChangePassword = mustChangePassword; }

    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}