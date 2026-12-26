ALTER TABLE t_store_onboarding_request
    ADD COLUMN business_type INT REFERENCES t_masters(master_id);
