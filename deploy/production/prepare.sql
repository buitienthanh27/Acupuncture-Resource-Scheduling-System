-- Run once on a dedicated new PostgreSQL 18 cluster with psql -X -d postgres.
-- Never drop or reuse an existing role, schema or database.
\set ON_ERROR_STOP on
DO $$
BEGIN
  IF current_database() <> 'postgres' OR current_setting('server_version_num')::int / 10000 <> 18
    OR EXISTS (SELECT FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres')
    OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('clinicflow_install','clinicflow_web'))
  THEN RAISE EXCEPTION 'Dedicated empty PostgreSQL 18 cluster required';
  END IF;
END $$;
BEGIN;
CREATE ROLE clinicflow_install LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE clinicflow_web LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
COMMIT;
CREATE DATABASE clinicflow OWNER clinicflow_install TEMPLATE template0 ENCODING 'UTF8';
REVOKE ALL ON DATABASE clinicflow FROM PUBLIC;
GRANT CONNECT ON DATABASE clinicflow TO clinicflow_web;
