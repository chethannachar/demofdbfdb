-- Food Rescue Platform - PostgreSQL source of truth
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(160) NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('Donor','NGO','Volunteer','Beneficiary','Administrator')),
  area VARCHAR(160),
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ngos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id),
  name VARCHAR(160) NOT NULL,
  service_areas TEXT[] NOT NULL DEFAULT '{}',
  operating_hours JSONB NOT NULL DEFAULT '{}',
  storage_capacity INTEGER NOT NULL DEFAULT 0,
  accepted_categories TEXT[] NOT NULL DEFAULT '{}',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id VARCHAR(30) UNIQUE NOT NULL,
  donor_id UUID NOT NULL REFERENCES users(id),
  food_name VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  quantity_kg NUMERIC(10,2) NOT NULL CHECK (quantity_kg > 0),
  meal_portions INTEGER NOT NULL CHECK (meal_portions > 0),
  remaining_portions INTEGER NOT NULL,
  preparation_time TIMESTAMPTZ NOT NULL,
  consumption_deadline TIMESTAMPTZ NOT NULL,
  storage_conditions TEXT NOT NULL,
  packaging TEXT NOT NULL,
  allergens TEXT,
  dietary_type VARCHAR(40),
  pickup_location TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  safety_status VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
