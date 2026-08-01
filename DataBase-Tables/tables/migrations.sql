CREATE TABLE t_roles
(
    role_id            SERIAL PRIMARY KEY,
    role_name          VARCHAR(100) UNIQUE NOT NULL,
    role_description   TEXT,
    is_active          BOOLEAN DEFAULT TRUE,
    created_by         INTEGER,
    created_date       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_by        INTEGER,
    modified_date      TIMESTAMP,
    restrict_role      BOOLEAN DEFAULT FALSE
);

INSERT INTO t_roles
(
    role_name,
    role_description,
    created_by
)
VALUES
('MASTER','System Super Administrator',1),
('ADMIN','Company Administrator',1),
('WAREHOUSE_MANAGER','Warehouse Manager',1),
('WAREHOUSE_USER','Warehouse User',1),
('SHOP_OWNER','Shop Owner',1),
('DELIVERY_BOY','Delivery Executive',1),
('CUSTOMER','Customer',1);


CREATE TABLE t_users
(
    userid              SERIAL PRIMARY KEY,
    username            VARCHAR(150) UNIQUE NOT NULL,
    firstname           VARCHAR(100) NOT NULL,
    lastname            VARCHAR(100),
    mobilenumber        VARCHAR(20),
    password            TEXT NOT NULL,

    role                VARCHAR(100),

    isactive            BOOLEAN DEFAULT FALSE,

    createddate         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modifieddate        TIMESTAMP,

    status              BOOLEAN DEFAULT TRUE,

    restrict_user       BOOLEAN DEFAULT FALSE,

    parent_user         INTEGER,

    role_id             INTEGER REFERENCES t_roles(role_id)
);

INSERT INTO t_users
(
username,
firstname,
lastname,
mobilenumber,
password,
role,
isactive,
status,
restrict_user,
parent_user,
role_id
)
VALUES

(
'master@gmail.com',
'Master',
'Administrator',
'9876543210',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'MASTER',
FALSE,
TRUE,
FALSE,
NULL,
1
),

(
'admin@gmail.com',
'Admin',
'User',
'9876543211',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'ADMIN',
FALSE,
TRUE,
FALSE,
1,
2
),

(
'warehouse@gmail.com',
'Warehouse',
'Manager',
'9876543212',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'WAREHOUSE_MANAGER',
FALSE,
TRUE,
FALSE,
2,
3
),

(
'warehouseuser@gmail.com',
'Warehouse',
'User',
'9876543213',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'WAREHOUSE_USER',
FALSE,
TRUE,
FALSE,
3,
4
),

(
'shopowner@gmail.com',
'Rahul',
'Store',
'9876543214',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'SHOP_OWNER',
FALSE,
TRUE,
FALSE,
2,
5
),

(
'delivery@gmail.com',
'Delivery',
'Executive',
'9876543215',
'$2b$12$KdHB7LpXMRi9bnmq2TzZyuRP214JQhXhPpZ/hv.2DB0qf8YsVPlsu',
'DELIVERY_BOY',
FALSE,
TRUE,
FALSE,
5,
6
);

CREATE TABLE t_permissions
(
    permission_id       SERIAL PRIMARY KEY,
    permission_name     VARCHAR(150),
    module_name         VARCHAR(150),
    description         TEXT
);

INSERT INTO t_permissions
(permission_name,module_name,description)
VALUES

('USER','Users','User Management'),

('ROLE','Roles','Role Management'),

('CATEGORY','Category','Category Management'),

('PRODUCT','Product','Product Management'),

('STORE','Store','Store Management'),

('WAREHOUSE','Warehouse','Warehouse Management'),

('PURCHASE_IN','Purchase','Purchase In'),

('PURCHASE_OUT','Purchase','Purchase Out'),

('REPORTS','Reports','Reports'),

('ONBOARDING','Onboarding','Store Onboarding');


CREATE TABLE t_role_permissions
(
    role_permission_id      SERIAL PRIMARY KEY,

    role_id                 INTEGER REFERENCES t_roles(role_id),

    permission_id           INTEGER REFERENCES t_permissions(permission_id),

    can_view                BOOLEAN DEFAULT FALSE,

    can_add                 BOOLEAN DEFAULT FALSE,

    can_edit                BOOLEAN DEFAULT FALSE,

    can_delete              BOOLEAN DEFAULT FALSE,

    can_approve             BOOLEAN DEFAULT FALSE
);


INSERT INTO t_role_permissions
(
role_id,
permission_id,
can_view,
can_add,
can_edit,
can_delete,
can_approve
)

SELECT
1,
permission_id,
TRUE,
TRUE,
TRUE,
TRUE,
TRUE
FROM t_permissions;

INSERT INTO t_role_permissions
(role_id,permission_id,can_view,can_add,can_edit,can_delete,can_approve)
VALUES

(2,1,TRUE,TRUE,TRUE,FALSE,FALSE),
(2,2,TRUE,FALSE,FALSE,FALSE,FALSE),
(2,3,TRUE,TRUE,TRUE,TRUE,FALSE),
(2,4,TRUE,TRUE,TRUE,TRUE,FALSE),
(2,5,TRUE,TRUE,TRUE,TRUE,FALSE),
(2,6,TRUE,TRUE,TRUE,FALSE,FALSE),
(2,7,TRUE,TRUE,TRUE,FALSE,FALSE),
(2,8,TRUE,TRUE,TRUE,FALSE,FALSE),
(2,9,TRUE,FALSE,FALSE,FALSE,FALSE),
(2,10,TRUE,TRUE,TRUE,FALSE,TRUE);

INSERT INTO t_role_permissions
(role_id,permission_id,can_view,can_add,can_edit,can_delete,can_approve)
VALUES

(5,3,TRUE,TRUE,TRUE,FALSE,FALSE),

(5,4,TRUE,TRUE,TRUE,FALSE,FALSE),

(5,7,TRUE,TRUE,FALSE,FALSE,FALSE),

(5,8,TRUE,TRUE,FALSE,FALSE,FALSE),

(5,9,TRUE,FALSE,FALSE,FALSE,FALSE);

INSERT INTO t_role_permissions
(role_id,permission_id,can_view,can_add,can_edit,can_delete,can_approve)
VALUES

(6,4,TRUE,FALSE,FALSE,FALSE,FALSE),

(6,5,TRUE,FALSE,FALSE,FALSE,FALSE);


CREATE TABLE t_category
(
    category_id             SERIAL PRIMARY KEY,

    category_name           VARCHAR(200) UNIQUE NOT NULL,

    category_description    TEXT,

    is_active               BOOLEAN DEFAULT TRUE,

    created_by              INTEGER,

    created_date            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by             INTEGER,

    modified_date           TIMESTAMP
);


INSERT INTO t_category
(
category_name,
category_description,
created_by
)
VALUES

('Vegetables','Fresh Vegetables',1),

('Fruits','Fresh Fruits',1),

('Dairy','Milk Products',1),

('Beverages','Cold Drinks & Juices',1),

('Snacks','Chips & Biscuits',1),

('Stationery','Office Stationery',1),

('Books','Educational Books',1),

('Electronics','Electronic Items',1),

('Personal Care','Cosmetics & Personal Care',1),

('Cleaning','Cleaning Products',1);

