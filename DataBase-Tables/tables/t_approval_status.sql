CREATE TABLE t_approval_status (
    approval_status_id SERIAL PRIMARY KEY,
    approval_name VARCHAR(100) NOT NULL,
    approval_description VARCHAR(255),

    display_order INTEGER DEFAULT 1,

    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,

    created_by INTEGER,
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP WITH TIME ZONE
);

INSERT INTO t_approval_status (
    approval_name,
    approval_description,
    display_order,
    is_active,
    is_deleted,
    created_by,
    created_date
)
VALUES
(
    'Pending',
    'Request is waiting for approval.',
    1,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'Approved',
    'Request has been approved.',
    2,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'Rejected',
    'Request has been rejected.',
    3,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'Cancelled',
    'Request has been cancelled.',
    4,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'Under Review',
    'Request is currently being reviewed by the approver.',
    5,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
);