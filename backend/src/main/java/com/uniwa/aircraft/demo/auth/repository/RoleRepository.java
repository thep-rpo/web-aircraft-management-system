package com.uniwa.aircraft.demo.auth.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.entity.RoleName;

import java.util.Optional; 	//When you write Optional<Role> findByCode(RoleName code);,
							//Spring Data JPA automatically returns Optional.of(role) 
							//if a matching role exists, or Optional.empty() if it doesn't,
							//forcing the caller to handle the missing case safely (e.g., .orElseThrow(...)).
//fixed names to abide to doc apianddatabase.md

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByCode(RoleName code);
}