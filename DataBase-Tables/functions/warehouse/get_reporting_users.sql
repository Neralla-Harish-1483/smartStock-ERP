CREATE OR REPLACE FUNCTION public.get_reporting_users(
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
    role_id INTEGER
)
LANGUAGE plpgsql
AS '
DECLARE
    v_role_id INTEGER;
BEGIN

    -- Get logged-in user role
    SELECT u.role_id
    INTO v_role_id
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
            u.role_id
        FROM t_users u
        WHERE u.role_id = 5
          AND u.is_deleted = FALSE
        ORDER BY u.firstname;

    -- Shop Owner (Role 5)
    ELSIF v_role_id = 5 THEN

        RETURN QUERY
        SELECT
            u.userid,
            u.employee_code,
            u.username,
            u.firstname,
            u.lastname,
            u.mobilenumber,
            u.role_id
        FROM t_users u
        WHERE u.userid = p_userid
          AND u.is_deleted = FALSE;

    -- Other Roles
    ELSE

        RETURN ;

    END IF;

END;
';