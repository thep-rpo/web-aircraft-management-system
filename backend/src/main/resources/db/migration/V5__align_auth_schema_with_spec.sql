-- 1. Align roles columns with Section 2.1: code (VARCHAR(50)) & name (VARCHAR(100))
ALTER TABLE roles
    CHANGE COLUMN name code VARCHAR(50) NOT NULL,
    CHANGE COLUMN description name VARCHAR(100) NOT NULL;

-- 2. Make users.role_id nullable (NULL when is_system_admin = true)
ALTER TABLE users
    DROP FOREIGN KEY fk_users_role;

ALTER TABLE users
    MODIFY COLUMN role_id BIGINT NULL,
    ADD CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id);

-- 3. Set sysadmin's role_id to NULL per Section 2.1 spec
UPDATE users
SET role_id = NULL
WHERE is_system_admin = TRUE;