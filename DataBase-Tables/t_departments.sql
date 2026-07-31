CREATE TABLE t_departments
(
    department_id SERIAL PRIMARY KEY,

    department_name VARCHAR(100) NOT NULL UNIQUE,

    department_code VARCHAR(20) NOT NULL UNIQUE,

    department_description VARCHAR(255),

    is_active BOOLEAN DEFAULT TRUE,

    is_deleted BOOLEAN DEFAULT FALSE,

    created_by INTEGER,

    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,

    modified_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO t_departments
(
    department_name,
    department_code,
    department_description,
    created_by,
    modified_by
)
VALUES
('Administration', 'ADM', 'Administration Department', 1, 1),

('Human Resources', 'HR', 'Human Resource Management', 1, 1),

('Information Technology', 'IT', 'Information Technology Department', 1, 1),

('Finance', 'FIN', 'Finance & Accounts Department', 1, 1),

('Sales', 'SAL', 'Sales Department', 1, 1),

('Marketing', 'MKT', 'Marketing Department', 1, 1),

('Purchase', 'PUR', 'Purchase & Procurement Department', 1, 1),

('Inventory', 'INV', 'Inventory Management Department', 1, 1),

('Warehouse', 'WH', 'Warehouse Operations Department', 1, 1),

('Production', 'PRD', 'Production Department', 1, 1),

('Quality Assurance', 'QA', 'Quality Assurance Department', 1, 1),

('Customer Support', 'CS', 'Customer Support Department', 1, 1),

('Research & Development', 'RND', 'Research and Development', 1, 1),

('Logistics', 'LOG', 'Logistics Department', 1, 1),

('Maintenance', 'MNT', 'Maintenance Department', 1, 1);