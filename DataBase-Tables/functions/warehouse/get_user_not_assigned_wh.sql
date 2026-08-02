CREATE OR REPLACE FUNCTION public.get_user_not_assigned_wh(
    p_userid INTEGER
)
RETURNS TABLE
(
    userid INTEGER,
    employee_code VARCHAR,
    username VARCHAR,
    firstname VARCHAR,
    lastname VARCHAR,
    mobilenumber VARCHAR,
    role_id INTEGER,
    warehouse_id INTEGER
)
LANGUAGE plpgsql
AS '
DECLARE
    v_role_id INTEGER;
    v_warehouse_id INTEGER;
BEGIN

    -- Get Logged-in User Details
    SELECT
        u.role_id,
        u.warehouse_id
    INTO
        v_role_id,
        v_warehouse_id
    FROM t_users u
    WHERE u.userid = p_userid
      AND u.is_deleted = FALSE;

    -- Master / Super Admin / Admin
    IF v_role_id IN (1,2,3) THEN

        RETURN QUERY
        SELECT
            u.userid,
            u.employee_code,
            u.username,
            u.firstname,
            u.lastname,
            u.mobilenumber,
            u.role_id,
            u.warehouse_id
        FROM t_users u
        WHERE u.parent_user IS NULL
          AND u.role_id NOT IN (1,2,3,5)
          AND u.is_deleted = FALSE
        ORDER BY u.firstname;

    -- Warehouse Manager
    ELSIF v_role_id = 5 THEN

        RETURN QUERY
        SELECT
            u.userid,
            u.employee_code,
            u.username,
            u.firstname,
            u.lastname,
            u.mobilenumber,
            u.role_id,
            u.warehouse_id
        FROM t_users u
        WHERE u.warehouse_id = v_warehouse_id
          AND u.parent_user IS NULL
          AND u.userid <> p_userid
          AND u.is_deleted = FALSE
        ORDER BY u.firstname;

    ELSE

        RETURN;

    END IF;

END;
';