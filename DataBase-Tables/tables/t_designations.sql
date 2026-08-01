CREATE TABLE t_designations
(
    designation_id SERIAL PRIMARY KEY,

    designation_name VARCHAR(100) NOT NULL UNIQUE,

    designation_code VARCHAR(20) NOT NULL UNIQUE,

    designation_description VARCHAR(255),

    is_active BOOLEAN DEFAULT TRUE,

    is_deleted BOOLEAN DEFAULT FALSE,

    created_by INTEGER,

    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,

    modified_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO t_designations
(
    designation_name,
    designation_code,
    designation_description,
    created_by,
    modified_by
)
VALUES
('Administrator', 'ADMIN', 'System Administrator', 1, 1),

('General Manager', 'GM', 'General Manager', 1, 1),

('Assistant General Manager', 'AGM', 'Assistant General Manager', 1, 1),

('Manager', 'MGR', 'Department Manager', 1, 1),

('Assistant Manager', 'AM', 'Assistant Manager', 1, 1),

('Team Lead', 'TL', 'Team Leader', 1, 1),

('Senior Executive', 'SE', 'Senior Executive', 1, 1),

('Executive', 'EXE', 'Executive', 1, 1),

('Senior Engineer', 'SENG', 'Senior Engineer', 1, 1),

('Software Engineer', 'SWE', 'Software Engineer', 1, 1),

('Junior Engineer', 'JENG', 'Junior Engineer', 1, 1),

('System Analyst', 'SA', 'System Analyst', 1, 1),

('Business Analyst', 'BA', 'Business Analyst', 1, 1),

('HR Executive', 'HRE', 'Human Resources Executive', 1, 1),

('HR Manager', 'HRM', 'Human Resources Manager', 1, 1),

('Accountant', 'ACC', 'Accounts Executive', 1, 1),

('Finance Manager', 'FM', 'Finance Manager', 1, 1),

('Warehouse Manager', 'WHM', 'Warehouse Manager', 1, 1),

('Warehouse Executive', 'WHE', 'Warehouse Executive', 1, 1),

('Store Keeper', 'SK', 'Store Keeper', 1, 1),

('Sales Executive', 'SALE', 'Sales Executive', 1, 1),

('Marketing Executive', 'MKT', 'Marketing Executive', 1, 1),

('Customer Support Executive', 'CSE', 'Customer Support Executive', 1, 1),

('Quality Analyst', 'QA', 'Quality Assurance Analyst', 1, 1),

('Intern', 'INT', 'Intern', 1, 1);