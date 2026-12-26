BEGIN;

SET LOCAL search_path = smartstock;

CREATE TABLE IF NOT EXISTS t_pharmacy_employees (
    user_id INTEGER,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150),
    department VARCHAR(80) NOT NULL,
    role VARCHAR(40) NOT NULL,
    permissions JSON NOT NULL,
    joined DATE NOT NULL,
    ended DATE,
    pay_type VARCHAR(10) NOT NULL,
    rate NUMERIC(12, 2) NOT NULL,
    allowance NUMERIC(12, 2) NOT NULL,
    overtime_rate NUMERIC(12, 2) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, user_id),
    FOREIGN KEY(user_id) REFERENCES t_users (userid),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_employees_store_id ON t_pharmacy_employees (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_shifts (
    name VARCHAR(80) NOT NULL,
    start TIME WITHOUT TIME ZONE NOT NULL,
    "end" TIME WITHOUT TIME ZONE NOT NULL,
    break_minutes INTEGER NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, name),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_shifts_store_id ON t_pharmacy_shifts (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_workdays (
    employee_id INTEGER NOT NULL,
    shift_id INTEGER,
    day DATE NOT NULL,
    status VARCHAR(16) NOT NULL,
    clock_in TIME WITHOUT TIME ZONE,
    clock_out TIME WITHOUT TIME ZONE,
    worked INTEGER NOT NULL,
    overtime INTEGER NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, employee_id, day),
    FOREIGN KEY(employee_id) REFERENCES t_pharmacy_employees (id),
    FOREIGN KEY(shift_id) REFERENCES t_pharmacy_shifts (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_workdays_store_id ON t_pharmacy_workdays (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_leave (
    employee_id INTEGER NOT NULL,
    start DATE NOT NULL,
    "end" DATE NOT NULL,
    paid BOOLEAN NOT NULL,
    reason VARCHAR(300) NOT NULL,
    status VARCHAR(16) NOT NULL,
    decided_by INTEGER,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(employee_id) REFERENCES t_pharmacy_employees (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_leave_store_id ON t_pharmacy_leave (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_advances (
    employee_id INTEGER NOT NULL,
    period DATE NOT NULL,
    reference VARCHAR(80) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, reference),
    CHECK (amount > 0),
    FOREIGN KEY(employee_id) REFERENCES t_pharmacy_employees (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_advances_store_id ON t_pharmacy_advances (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_payslips (
    employee_id INTEGER NOT NULL,
    period DATE NOT NULL,
    status VARCHAR(12) NOT NULL,
    breakdown JSON NOT NULL,
    gross NUMERIC(12, 2) NOT NULL,
    net NUMERIC(12, 2) NOT NULL,
    approved_by INTEGER,
    approved_at TIMESTAMP WITH TIME ZONE,
    paid_by INTEGER,
    paid_at TIMESTAMP WITH TIME ZONE,
    payment_reference VARCHAR(80),
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, employee_id, period),
    UNIQUE (store_id, payment_reference),
    FOREIGN KEY(employee_id) REFERENCES t_pharmacy_employees (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_payslips_store_id ON t_pharmacy_payslips (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_salary_expenses (
    payslip_id INTEGER NOT NULL,
    period DATE NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (payslip_id),
    FOREIGN KEY(payslip_id) REFERENCES t_pharmacy_payslips (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_salary_expenses_store_id ON t_pharmacy_salary_expenses (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_staff_events (
    employee_id INTEGER,
    action VARCHAR(40) NOT NULL,
    record VARCHAR(150) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(employee_id) REFERENCES t_pharmacy_employees (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_staff_events_store_id ON t_pharmacy_staff_events (store_id);

CREATE OR REPLACE FUNCTION smartstock.protect_pharmacy_staff_events()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Pharmacy workforce history is append-only';
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pharmacy_staff_guard'
                   AND tgrelid = 'smartstock.t_pharmacy_staff_events'::regclass) THEN
        CREATE TRIGGER pharmacy_staff_guard BEFORE UPDATE OR DELETE OR TRUNCATE
        ON smartstock.t_pharmacy_staff_events FOR EACH STATEMENT
        EXECUTE FUNCTION smartstock.protect_pharmacy_staff_events();
    END IF;
END $$;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pharmacy_salary_guard'
                   AND tgrelid = 'smartstock.t_pharmacy_salary_expenses'::regclass) THEN
        CREATE TRIGGER pharmacy_salary_guard BEFORE UPDATE OR DELETE OR TRUNCATE
        ON smartstock.t_pharmacy_salary_expenses FOR EACH STATEMENT
        EXECUTE FUNCTION smartstock.protect_pharmacy_staff_events();
    END IF;
END $$;
COMMIT;
