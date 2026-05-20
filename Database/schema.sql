CREATE TABLE BRANCH (
  PK_branch_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  oracle_code VARCHAR(100),
  branch_name VARCHAR(255),
  lessee VARCHAR(255),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE LESSOR (
  PK_lessor_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name VARCHAR(255),
  nic VARCHAR(20),
  address TEXT,
  bank_name VARCHAR(255),
  account_number VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE LEASE (
  PK_lease_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  FK_branch_id INT,
  FK_lessor_id INT,
  lease_no VARCHAR(100),
  lease_property_address TEXT,
  sqft INT,
  start_date DATE,
  end_date DATE,
  extensions TEXT,
  number_of_years INT,
  remaining_period VARCHAR(100),
  rent_advance NUMERIC(12,2),
  rent_advance_period INT,
  refundable_deposit NUMERIC(12,2),
  notice_period_months INT,
  remarks TEXT,
  agreement_value NUMERIC(12,2),
  lease_status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (FK_branch_id)
      REFERENCES BRANCH(PK_branch_id),

  FOREIGN KEY (FK_lessor_id)
      REFERENCES LESSOR(PK_lessor_id)
);

CREATE TABLE LEASE_PAYMENT_SCHEDULE (
  PK_payment_schedule_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  FK_lease_id INT,
  lease_year INT,
  gross_amount NUMERIC(12,2),
  paid_amount NUMERIC(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (FK_lease_id)
      REFERENCES LEASE(PK_lease_id)
);

CREATE TYPE user_role AS ENUM ('admin', 'user');

CREATE TABLE "USER" (
  PK_user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  password_hash VARCHAR(255),
  full_name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  role user_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE REFRESH_TOKENS (
  PK_refresh_token_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  FK_user_id INT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (FK_user_id)
      REFERENCES "USER"(PK_user_id) ON DELETE CASCADE
);

CREATE TABLE REVOKED_TOKENS (
  pk_revoked_token_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  jti VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);