CREATE OR REPLACE FUNCTION public.get_warehouse_staff(
    p_warehouse_id INTEGER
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
    parent_user INTEGER
)
LANGUAGE plpgsql
AS '
BEGIN

    RETURN QUERY

    SELECT
        u.userid,
        u.employee_code,
        u.username,
        u.firstname,
        u.lastname,
        u.mobilenumber,
        u.role_id,
        u.parent_user
    FROM t_users u
    WHERE u.parent_user IN
    (
        SELECT tu.userid
        FROM t_users tu
        WHERE tu.userid IN
        (
            SELECT warehouse_manager_id
            FROM t_warehouse
            WHERE warehouse_id = p_warehouse_id
        )
    )
    AND u.is_deleted = FALSE
    ORDER BY u.firstname ASC;

END;
';