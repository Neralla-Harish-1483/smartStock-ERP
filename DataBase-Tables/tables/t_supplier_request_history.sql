CREATE TABLE t_supplier_request_history (
    history_id SERIAL PRIMARY KEY,

    supplier_request_id INTEGER NOT NULL,

    request_status INTEGER,

    action VARCHAR(100) NOT NULL,

    remarks TEXT,

    action_by INTEGER,

    action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    created_by INTEGER,

    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    is_deleted BOOLEAN DEFAULT FALSE
);

INSERT INTO t_supplier_request_history (
    supplier_request_id,
    request_status,
    action,
    remarks,
    action_by,
    action_date,
    created_by,
    created_date,
    is_deleted
)
VALUES
(
    1,
    1,
    'REQUEST_SUBMITTED',
    'Supplier request submitted by warehouse manager.',
    12,
    '2026-08-10 09:00:00',
    12,
    '2026-08-10 09:00:00',
    FALSE
),
(
    1,
    4,
    'UNDER_REVIEW',
    'Admin started reviewing supplier request.',
    1,
    '2026-08-10 10:15:00',
    1,
    '2026-08-10 10:15:00',
    FALSE
),
(
    1,
    2,
    'APPROVED',
    'Supplier request approved for onboarding.',
    1,
    '2026-08-10 11:00:00',
    1,
    '2026-08-10 11:00:00',
    FALSE
),
(
    2,
    1,
    'REQUEST_SUBMITTED',
    'New supplier request submitted.',
    12,
    '2026-08-11 09:30:00',
    12,
    '2026-08-11 09:30:00',
    FALSE
),
(
    3,
    1,
    'REQUEST_SUBMITTED',
    'Supplier request submitted by warehouse manager.',
    18,
    '2026-08-11 10:00:00',
    18,
    '2026-08-11 10:00:00',
    FALSE
),
(
    3,
    3,
    'REJECTED',
    'Supplier does not meet current business requirements.',
    1,
    '2026-08-11 14:00:00',
    1,
    '2026-08-11 14:00:00',
    FALSE
);