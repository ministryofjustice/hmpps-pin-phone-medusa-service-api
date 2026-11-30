import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261126125100 extends Migration {
    override async up(): Promise<void> {
        const password = process.env.DPR_DB_PASSWORD;
        if (!password) {
            throw new Error("DPR_DB_PASSWORD environment variable is required to run this migration.");
        }

        // Escape any single quotes in the password to prevent SQL syntax/injection errors
        const escapedPassword = password.replace(/'/g, "''");
        this.addSql(`
        DO $$
            BEGIN
                IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'digital_prison_reporting') THEN
                    EXECUTE format('CREATE ROLE digital_prison_reporting WITH LOGIN PASSWORD %L', '${escapedPassword}');
                ELSE
                    EXECUTE format('ALTER ROLE digital_prison_reporting WITH PASSWORD %L', '${escapedPassword}');
                END IF;

            -- Safely grant rds_superuser only when running on AWS RDS (or if present locally)
                IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'rds_superuser') THEN
                    GRANT rds_superuser TO digital_prison_reporting;
                END IF;
            -- Safely grant rds_replication only when running on AWS RDS (or if present locally)
                IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'rds_replication') THEN
                    GRANT rds_replication TO digital_prison_reporting;
                END IF;
            END
        $$;

        GRANT USAGE ON SCHEMA public TO digital_prison_reporting;
        GRANT SELECT ON ALL TABLES IN SCHEMA public TO digital_prison_reporting;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO digital_prison_reporting;
    `)
    }

    async down(): Promise<void> {
        this.addSql(`
            ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT ON TABLES FROM digital_prison_reporting;
            REVOKE SELECT ON ALL TABLES IN SCHEMA public FROM digital_prison_reporting;
            REVOKE USAGE ON SCHEMA public FROM digital_prison_reporting;
            DO $$
                BEGIN
                    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'rds_replication') THEN
                        REVOKE rds_replication FROM digital_prison_reporting;
                    END IF;
                    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'rds_superuser') THEN
                        REVOKE rds_superuser FROM digital_prison_reporting;
                    END IF;
                END
            $$;
            DROP ROLE IF EXISTS digital_prison_reporting;
        `);
    }
}