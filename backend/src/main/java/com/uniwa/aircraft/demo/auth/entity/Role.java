package com.uniwa.aircraft.demo.auth.entity;
//ExplicitSetters getters to avoid installing LombokPlugin(Independent of IDE approach picked)
//FIXED SOME VARIABLES NAMES TO ABIDE by the API and DATA model . md

import jakarta.persistence.*;

@Entity
@Table(name = "roles")
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "code", nullable = false, unique = true, length = 50)
    private RoleName code;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    public Role() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public RoleName getCode() { return code; }
    public void setCode(RoleName code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}