package com.uniwa.aircraft.demo.auth;

import com.uniwa.aircraft.demo.auth.dto.CreateUserRequest;
import com.uniwa.aircraft.demo.auth.dto.UserResponse;
import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.entity.RoleName;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.RoleRepository;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;
import com.uniwa.aircraft.demo.auth.service.UserManagementService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserManagementServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserManagementService userManagementService;

    private Role procurementRole;
    private Role engineerRole;
    private User sysAdmin;
    private User procurementRoleAdmin;
    private User regularUser;

    @BeforeEach
    void setUp() {
        procurementRole = new Role();
        procurementRole.setId(1L);
        procurementRole.setCode(RoleName.PROCUREMENT_OFFICER);
        procurementRole.setName("Αξιωματικός Προμηθειών");

        engineerRole = new Role();
        engineerRole.setId(2L);
        engineerRole.setCode(RoleName.FLEET_ENGINEER);
        engineerRole.setName("Μηχανικός Στόλου");

        sysAdmin = new User();
        sysAdmin.setId(1L);
        sysAdmin.setUsername("sysadmin");
        sysAdmin.setSystemAdmin(true);
        sysAdmin.setRoleAdmin(false);

        procurementRoleAdmin = new User();
        procurementRoleAdmin.setId(2L);
        procurementRoleAdmin.setUsername("admin_procurement");
        procurementRoleAdmin.setRole(procurementRole);
        procurementRoleAdmin.setRoleAdmin(true);
        procurementRoleAdmin.setSystemAdmin(false);

        regularUser = new User();
        regularUser.setId(3L);
        regularUser.setUsername("officer1");
        regularUser.setRole(procurementRole);
        regularUser.setRoleAdmin(false);
        regularUser.setSystemAdmin(false);
    }

    @Test
    void systemAdmin_canCreateUserForAnyRole() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("new_engineer");
        req.setPassword("ValidPass1!");
        req.setRoleCode("FLEET_ENGINEER");
        req.setRoleAdmin(false);
        req.setSystemAdmin(false);

        when(userRepository.findByUsername("sysadmin")).thenReturn(Optional.of(sysAdmin));
        when(userRepository.existsByUsername("new_engineer")).thenReturn(false);
        when(roleRepository.findByCode(RoleName.FLEET_ENGINEER)).thenReturn(Optional.of(engineerRole));
        when(passwordEncoder.encode("ValidPass1!")).thenReturn("$2a$10$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        UserResponse res = userManagementService.createUser(req, "sysadmin");

        assertEquals("new_engineer", res.getUsername());
        assertEquals("FLEET_ENGINEER", res.getRoleCode());
        assertTrue(res.isMustChangePassword());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void roleAdmin_canCreateUserOnlyInOwnRole() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("new_officer");
        req.setPassword("ValidPass1!");
        req.setRoleCode("PROCUREMENT_OFFICER");

        when(userRepository.findByUsername("admin_procurement")).thenReturn(Optional.of(procurementRoleAdmin));
        when(userRepository.existsByUsername("new_officer")).thenReturn(false);
        when(passwordEncoder.encode("ValidPass1!")).thenReturn("$2a$10$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse res = userManagementService.createUser(req, "admin_procurement");

        assertEquals("PROCUREMENT_OFFICER", res.getRoleCode());
        assertFalse(res.isRoleAdmin());
        assertFalse(res.isSystemAdmin());
    }

    @Test
    void roleAdmin_cannotCreateUserInDifferentRole() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("rogue_engineer");
        req.setPassword("ValidPass1!");
        req.setRoleCode("FLEET_ENGINEER");

        when(userRepository.findByUsername("admin_procurement")).thenReturn(Optional.of(procurementRoleAdmin));
        when(userRepository.existsByUsername("rogue_engineer")).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> userManagementService.createUser(req, "admin_procurement"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void roleAdmin_cannotGrantAdminPrivileges() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("another_admin");
        req.setPassword("ValidPass1!");
        req.setRoleCode("PROCUREMENT_OFFICER");
        req.setRoleAdmin(true);

        when(userRepository.findByUsername("admin_procurement")).thenReturn(Optional.of(procurementRoleAdmin));
        when(userRepository.existsByUsername("another_admin")).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> userManagementService.createUser(req, "admin_procurement"));
    }

    @Test
    void createUser_throwsConflictWhenUsernameAlreadyExists() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("officer1");
        req.setPassword("ValidPass1!");

        when(userRepository.findByUsername("sysadmin")).thenReturn(Optional.of(sysAdmin));
        when(userRepository.existsByUsername("officer1")).thenReturn(true);

        assertThrows(IllegalStateException.class,
                () -> userManagementService.createUser(req, "sysadmin"));
    }

    @Test
    void regularUser_cannotListUsers() {
        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(regularUser));

        assertThrows(AccessDeniedException.class,
                () -> userManagementService.getVisibleUsers("officer1"));
    }

    @Test
    void roleAdmin_seesOnlyUsersOfOwnRole() {
        when(userRepository.findByUsername("admin_procurement")).thenReturn(Optional.of(procurementRoleAdmin));
        when(userRepository.findAllByRoleId(1L)).thenReturn(List.of(procurementRoleAdmin, regularUser));

        List<UserResponse> visible = userManagementService.getVisibleUsers("admin_procurement");

        assertEquals(2, visible.size());
        verify(userRepository).findAllByRoleId(1L);
        verify(userRepository, never()).findAll();
    }
}