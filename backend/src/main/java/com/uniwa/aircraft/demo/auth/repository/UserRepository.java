package com.uniwa.aircraft.demo.auth.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.uniwa.aircraft.demo.auth.entity.User;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);
    List<User> findAllByRoleId(Long roleId);
}