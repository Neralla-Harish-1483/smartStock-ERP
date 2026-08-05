CREATE TABLE t_store_onboarding_history
(
    history_id SERIAL PRIMARY KEY,

    request_id INT NOT NULL,

    request_number VARCHAR(30),

    warehouse_id INT,

    store_id INT,

    action_type VARCHAR(50) NOT NULL,
    -- Request Submitted
    -- Under Review
    -- Need More Information
    -- Approved
    -- Rejected
    -- Onboarding Started
    -- Store Created
    -- Completed
    -- Cancelled

    previous_status INT,
    current_status INT,

    remarks TEXT,

    action_by INT NOT NULL,

    action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    created_by INT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    is_deleted BOOLEAN DEFAULT FALSE,

    CONSTRAINT fk_history_request
        FOREIGN KEY (request_id)
        REFERENCES t_store_onboarding_request(request_id),

    CONSTRAINT fk_history_store
        FOREIGN KEY (store_id)
        REFERENCES t_stores(store_id),

    CONSTRAINT fk_history_user
        FOREIGN KEY (action_by)
        REFERENCES t_users(userid),

    CONSTRAINT fk_history_prev_status
        FOREIGN KEY (previous_status)
        REFERENCES t_approval_status(approval_status_id),

    CONSTRAINT fk_history_current_status
        FOREIGN KEY (current_status)
        REFERENCES t_approval_status(approval_status_id)
);