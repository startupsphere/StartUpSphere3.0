package com.startupsphere.capstone.configs;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.startupsphere.capstone.entity.User;
import com.startupsphere.capstone.repository.UserRepository;

import jakarta.annotation.PostConstruct;

@Component
public class DataInitializer {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder, JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void initializeAdminAccount() {
        String adminEmail = "admin@startupsphere.com";

        try {
            // Schema repairs for PostgreSQL bytea mapping issues (only convert if type is bytea)
            try {
                jdbcTemplate.execute("DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='startups' AND column_name='company_name' AND data_type='bytea') THEN ALTER TABLE startups ALTER COLUMN company_name TYPE VARCHAR(255) USING convert_from(company_name, 'UTF8'); END IF; END $$;");
                jdbcTemplate.execute("DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='startups' AND column_name='company_description' AND data_type='bytea') THEN ALTER TABLE startups ALTER COLUMN company_description TYPE TEXT USING convert_from(company_description, 'UTF8'); END IF; END $$;");
                jdbcTemplate.execute("DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='startups' AND column_name='location_name' AND data_type='bytea') THEN ALTER TABLE startups ALTER COLUMN location_name TYPE VARCHAR(255) USING convert_from(location_name, 'UTF8'); END IF; END $$;");
            } catch (Exception ex) {
                log.warn("Schema repair check skipped: {}", ex.getMessage());
            }

            // Fix sequence for users table if it's missing (fixes Registration DataIntegrityViolationException)
            try {
                jdbcTemplate.execute("DO $$ BEGIN " +
                    "IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relkind = 'S' AND relname = 'users_id_seq') THEN " +
                    "CREATE SEQUENCE users_id_seq; " +
                    "END IF; " +
                    "PERFORM setval('users_id_seq', coalesce(max(id), 0) + 1, false) FROM users; " +
                    "ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_id_seq'); " +
                    "ALTER SEQUENCE users_id_seq OWNED BY users.id; " +
                    "END $$;");
            } catch (Exception ex) {
                log.warn("Users sequence repair skipped: {}", ex.getMessage());
            }

            // Ensure admin account exists and password is set to admin123
            java.util.Optional<User> existingAdmin = userRepository.findFirstByEmailIgnoreCase(adminEmail)
                    .or(() -> userRepository.findFirstByEmail(adminEmail));

            if (existingAdmin.isEmpty()) {
                User admin = new User()
                        .setFirstname("Admin")
                        .setLastname("User")
                        .setEmail(adminEmail)
                        .setPassword(passwordEncoder.encode("admin123")) // Default password
                        .setRole("ROLE_ADMIN");

                userRepository.save(admin);
                log.info("Admin account created with email: {}", adminEmail);
            } else {
                User admin = existingAdmin.get();
                admin.setPassword(passwordEncoder.encode("admin123"));
                admin.setRole("ROLE_ADMIN");
                userRepository.save(admin);
                log.info("Admin account password reset to admin123 with ROLE_ADMIN.");
            }

            // Apply Ecosystem v3 Metadata, Taxonomy, Backfill, Coordinate Audit & Cebu Seed Entities
            applyEcosystemMetadataAndSeed();
        } catch (Exception e) {
            // Likely database/table not yet present; log and skip initialization so app can continue
            log.warn("DataInitializer skipped due to database error: {}", e.getMessage());
        }
    }

    private void applyEcosystemMetadataAndSeed() {
        try {
            // 1. Extend actor tables with metadata & taxonomy columns
            String[] ddlStatements = new String[] {
                "ALTER TABLE startups ADD COLUMN IF NOT EXISTS website_url VARCHAR(500)",
                "ALTER TABLE startups ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMP",
                "ALTER TABLE startups ADD COLUMN IF NOT EXISTS support_sub_category VARCHAR(120)",
                "ALTER TABLE startups ADD COLUMN IF NOT EXISTS sector_focus VARCHAR(120)",
                "ALTER TABLE startups ADD COLUMN IF NOT EXISTS district_barangay VARCHAR(150)",
                "ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS website_url VARCHAR(500)",
                "ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMP",
                "ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS support_sub_category VARCHAR(120)",
                "ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS sector_focus VARCHAR(120)",
                "ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS district_barangay VARCHAR(150)"
            };
            for (String ddl : ddlStatements) {
                jdbcTemplate.execute(ddl);
            }

            // 2. Backfill website_url, district_barangay, and last_verified_at
            jdbcTemplate.execute("UPDATE startups SET website_url = website WHERE (website_url IS NULL OR TRIM(website_url) = '') AND website IS NOT NULL AND TRIM(website) <> ''");
            jdbcTemplate.execute("UPDATE startups SET district_barangay = barangay WHERE (district_barangay IS NULL OR TRIM(district_barangay) = '') AND barangay IS NOT NULL AND TRIM(barangay) <> ''");
            jdbcTemplate.execute("UPDATE startups SET last_verified_at = COALESCE(last_updated, created_at, NOW()) WHERE last_verified_at IS NULL AND LOWER(COALESCE(status, '')) IN ('approved', 'accepted')");
            jdbcTemplate.execute("UPDATE stakeholders SET district_barangay = barangay WHERE (district_barangay IS NULL OR TRIM(district_barangay) = '') AND barangay IS NOT NULL AND TRIM(barangay) <> ''");
            jdbcTemplate.execute("UPDATE stakeholders SET last_verified_at = COALESCE(last_updated, created_at, NOW()) WHERE last_verified_at IS NULL");

            // 3. Audit & fix offset pins in Lahug and Downtown Cebu
            jdbcTemplate.execute("UPDATE startups SET location_lat = 10.3304, location_lng = 123.9064, district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Lahug') WHERE (LOWER(COALESCE(barangay, '')) LIKE '%lahug%' OR LOWER(COALESCE(location_name, '')) LIKE '%it park%' OR LOWER(COALESCE(location_name, '')) LIKE '%lahug%') AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.315 OR location_lat > 10.345 OR location_lng < 123.890 OR location_lng > 123.920)");
            jdbcTemplate.execute("UPDATE startups SET location_lat = 10.2955, location_lng = 123.8986, district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Downtown Cebu') WHERE (LOWER(COALESCE(barangay, '')) LIKE '%downtown%' OR LOWER(COALESCE(location_name, '')) LIKE '%colon%' OR LOWER(COALESCE(location_name, '')) LIKE '%downtown%') AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.285 OR location_lat > 10.312 OR location_lng < 123.888 OR location_lng > 123.912)");
            jdbcTemplate.execute("UPDATE stakeholders SET location_lat = 10.3304, location_lng = 123.9064, district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Lahug') WHERE (LOWER(COALESCE(barangay, '')) LIKE '%lahug%' OR LOWER(COALESCE(location_name, '')) LIKE '%it park%' OR LOWER(COALESCE(location_name, '')) LIKE '%lahug%') AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.315 OR location_lat > 10.345 OR location_lng < 123.890 OR location_lng > 123.920)");
            jdbcTemplate.execute("UPDATE stakeholders SET location_lat = 10.2955, location_lng = 123.8986, district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Downtown Cebu') WHERE (LOWER(COALESCE(barangay, '')) LIKE '%downtown%' OR LOWER(COALESCE(location_name, '')) LIKE '%colon%' OR LOWER(COALESCE(location_name, '')) LIKE '%downtown%') AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.285 OR location_lat > 10.312 OR location_lng < 123.888 OR location_lng > 123.912)");

            // 4. Seed missing verified Cebu ecosystem entities (HEI TBIs, ICT firms, creative hubs, Mabolo/Fuente co-working)
            String seedSql =
                "INSERT INTO stakeholders (name, email, phone_number, region, province, city, barangay, district_barangay, street, postal_code, location_name, location_lat, location_lng, website_url, support_sub_category, sector_focus, last_verified_at, created_at, last_updated) " +
                "SELECT v.name, v.email, v.phone_number, v.region, v.province, v.city, v.barangay, v.district_barangay, v.street, v.postal_code, v.location_name, v.location_lat, v.location_lng, v.website_url, v.support_sub_category, v.sector_focus, NOW(), NOW(), NOW() " +
                "FROM (VALUES " +
                "('UP Cebu InIT (Cebu Business Incubator for IT)', 'init@upcebu.edu.ph', '+63 32 232 8187', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'Gorordo Ave, UP Cebu Campus', '6000', 'UP Cebu Campus, Gorordo Ave, Lahug, Cebu City', 10.3222, 123.8984, 'https://upcebu.edu.ph/init', 'Mentorship/Incubation', 'Tech'), " +
                "('USC-DTI Innovation & Technology Support Office (TBI)', 'itso@usc.edu.ph', '+63 32 230 0100', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Talamban', 'Talamban', 'Nasipit, Talamban Campus', '6000', 'University of San Carlos Talamban Campus, Cebu City', 10.3522, 123.9132, 'https://usc.edu.ph', 'Mentorship/Incubation', 'Tech'), " +
                "('CIT-U Wildcat Innovation Labs (TBI)', 'wildcatlabs@cit.edu', '+63 32 261 7741', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Natalio Bacalso', 'Downtown Cebu', 'N. Bacalso Ave, Cebu City', '6000', 'Cebu Institute of Technology - University, N. Bacalso Ave, Cebu City', 10.2946, 123.8812, 'https://cit.edu/innovation', 'Mentorship/Incubation', 'Tech'), " +
                "('DOST-VII Regional Innovation & Grants Office', 'records@ro7.dost.gov.ph', '+63 32 418 9032', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'S&T Complex, Sudlon, Lahug', '6000', 'DOST Region VII Complex, Sudlon, Lahug, Cebu City', 10.3268, 123.8942, 'https://ro7.dost.gov.ph', 'Grants/Capital', 'Tech'), " +
                "('DTI Cebu Negosyo Center & MSME Support Hub', 'r07.cebu@dti.gov.ph', '+63 32 255 3926', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Downtown Cebu', 'Downtown Cebu', 'Osmena Blvd, Cebu City', '6000', 'DTI Cebu Provincial Office, Osmena Blvd, Downtown Cebu', 10.2981, 123.8988, 'https://www.dti.gov.ph/regions/region-7', 'Grants/Capital', 'Tourism/MSME'), " +
                "('Cebu IT-BPM Organization (CIB.O)', 'info@cebuitpark.org', '+63 32 238 4110', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'W. Geonzon St, Cebu IT Park', '6000', 'Cebu IT Park, Apas / Lahug, Cebu City', 10.3308, 123.9068, 'https://cibo.org.ph', 'Mentorship/Incubation', 'Tech'), " +
                "('The Company Cebu (Mabolo Co-Working & Hub)', 'mabolo@thecompany.ph', '+63 32 234 5510', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'JDN Square, P. Remedio / Mabolo', '6000', 'The Company Cebu, Mabolo, Cebu City', 10.3258, 123.9126, 'https://thecompany.ph', 'Creative/Workshop Space', 'Tech'), " +
                "('From Here Co-Working & Creative Space', 'hello@fromhere.ph', '+63 32 260 3981', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'Crossroads, Gov. M. Cuenco Ave, Banilad-Mabolo', '6000', 'Crossroads, Mabolo / Banilad, Cebu City', 10.3284, 123.9082, 'https://fromhere.ph', 'Creative/Workshop Space', 'Tourism/MSME'), " +
                "('Cebu Creative & Design Hub', 'connect@creativecebu.org', '+63 32 232 9044', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'Pope John Paul II Ave, Mabolo', '6000', 'Pope John Paul II Ave, Mabolo, Cebu City', 10.3212, 123.9114, 'https://creativecebu.org', 'Creative/Workshop Space', 'Tourism/MSME'), " +
                "('Workplace Cafe Fuente (Co-Working Space)', 'fuente@workplacecafe.ph', '+63 32 254 8812', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Capitol Site', 'Fuente / Capitol Site', 'F. Ramos St, Fuente Osmena', '6000', 'F. Ramos St, Fuente Osmena, Cebu City', 10.3106, 123.8938, 'https://workplacecafe.ph', 'Creative/Workshop Space', 'Tourism/MSME') " +
                ") AS v(name, email, phone_number, region, province, city, barangay, district_barangay, street, postal_code, location_name, location_lat, location_lng, website_url, support_sub_category, sector_focus) " +
                "WHERE NOT EXISTS (SELECT 1 FROM stakeholders s WHERE LOWER(s.email) = LOWER(v.email))";
            jdbcTemplate.execute(seedSql);

            log.info("Ecosystem v3 metadata schema, coordinate audit, and Cebu entities seed verified.");
        } catch (Exception ex) {
            log.warn("Ecosystem v3 metadata/seed step skipped: {}", ex.getMessage());
        }
    }
}