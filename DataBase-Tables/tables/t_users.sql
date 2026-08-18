-- Alter t_users -- 31-07-2026
ALTER TABLE t_users
ADD COLUMN employee_code VARCHAR(20);

ALTER TABLE t_users
ADD COLUMN designation VARCHAR(100);

ALTER TABLE t_users
ADD COLUMN department VARCHAR(100);

ALTER TABLE t_users
ADD COLUMN date_of_joining DATE;

ALTER TABLE t_users
ADD COLUMN profile_image VARCHAR(255);

-- Reporting Structure
ALTER TABLE t_users
ADD COLUMN parent_user INTEGER;

ALTER TABLE t_users
ADD CONSTRAINT fk_users_parent
FOREIGN KEY (parent_user)
REFERENCES t_users(userid);

-- Security
ALTER TABLE t_users
ADD COLUMN last_login TIMESTAMP;

ALTER TABLE t_users
ADD COLUMN failed_login_attempts INTEGER DEFAULT 0;

ALTER TABLE t_users
ADD COLUMN account_locked BOOLEAN DEFAULT FALSE;

ALTER TABLE t_users
ADD COLUMN password_changed_on TIMESTAMP;

ALTER TABLE t_users
ADD COLUMN email_verified BOOLEAN DEFAULT FALSE;

-- Soft Delete
ALTER TABLE t_users
ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;

-- Audit Columns
ALTER TABLE t_users
ADD COLUMN created_by INTEGER;

ALTER TABLE t_users
ADD COLUMN modified_by INTEGER;

ALTER TABLE t_users
ADD CONSTRAINT fk_users_created_by
FOREIGN KEY (created_by)
REFERENCES t_users(userid);

ALTER TABLE t_users
ADD CONSTRAINT fk_users_modified_by
FOREIGN KEY (modified_by)
REFERENCES t_users(userid);

-- Remarks
ALTER TABLE t_users
ADD COLUMN remarks TEXT;


ALTER TABLE t_users
DROP COLUMN designation,
DROP COLUMN department;

ALTER TABLE t_users
ADD COLUMN designation_id INTEGER REFERENCES t_designations(designation_id),
ADD COLUMN department_id INTEGER REFERENCES t_departments(department_id);

ALTER TABLE t_users
ADD CONSTRAINT fk_users_department
FOREIGN KEY (department_id)
REFERENCES t_departments(department_id);

ALTER TABLE t_users
ADD CONSTRAINT fk_users_designation
FOREIGN KEY (designation_id)
REFERENCES t_designations(designation_id);


-- 31-07-2026
-- if we are dropping this then create user wont happen,
ALTER TABLE t_users
DROP COLUMN role;



-- 01-07-2026


alter table t_users
add column warehouse_id int

ALTER TABLE t_users
ADD CONSTRAINT fk_t_users_warehouse
FOREIGN KEY (warehouse_id)
REFERENCES t_warehouse (warehouse_id);


alter table t_users
add column supplier_id integer;

alter table t_users
add column manufacturer_id integer;


alter table t_users
add constraint fk_manufacturer_id
foreign key (manufacturer_id)
references t_manufacturers(manufacturer_id);


alter table t_users
add constraint fk_supplier_id
foreign key (supplier_id)
references t_suppliers(supplier_id);
