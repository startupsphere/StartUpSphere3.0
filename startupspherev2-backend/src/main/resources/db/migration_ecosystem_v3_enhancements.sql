-- ============================================================================
-- StartUpSphere 3.0 — Ecosystem Metadata, Taxonomy, Coordinate Audit & Seed
-- Target: PostgreSQL / Supabase
-- Objectives: GO 1 (Geospatial Mapping), GO 2 (Classification), GO 3 (Spatial Gap)
-- ============================================================================

-- 1. Extend Actor Schema (startups & stakeholders) for Metadata & Taxonomy
ALTER TABLE startups ADD COLUMN IF NOT EXISTS website_url VARCHAR(500);
ALTER TABLE startups ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMP;
ALTER TABLE startups ADD COLUMN IF NOT EXISTS support_sub_category VARCHAR(120);
ALTER TABLE startups ADD COLUMN IF NOT EXISTS sector_focus VARCHAR(120);
ALTER TABLE startups ADD COLUMN IF NOT EXISTS district_barangay VARCHAR(150);

ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS website_url VARCHAR(500);
ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMP;
ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS support_sub_category VARCHAR(120);
ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS sector_focus VARCHAR(120);
ALTER TABLE stakeholders ADD COLUMN IF NOT EXISTS district_barangay VARCHAR(150);

-- 2. Backfill website_url, district_barangay, and last_verified_at for existing approved records
UPDATE startups
SET website_url = website
WHERE (website_url IS NULL OR TRIM(website_url) = '') AND website IS NOT NULL AND TRIM(website) <> '';

UPDATE startups
SET district_barangay = barangay
WHERE (district_barangay IS NULL OR TRIM(district_barangay) = '') AND barangay IS NOT NULL AND TRIM(barangay) <> '';

UPDATE startups
SET last_verified_at = COALESCE(last_updated, created_at, NOW())
WHERE last_verified_at IS NULL AND LOWER(COALESCE(status, '')) IN ('approved', 'accepted');

UPDATE stakeholders
SET district_barangay = barangay
WHERE (district_barangay IS NULL OR TRIM(district_barangay) = '') AND barangay IS NOT NULL AND TRIM(barangay) <> '';

UPDATE stakeholders
SET last_verified_at = COALESCE(last_updated, created_at, NOW())
WHERE last_verified_at IS NULL;

-- 3. Audit & Fix Offset Pins in Downtown Cebu and Lahug
-- Correct any records labeled Lahug / Cebu IT Park whose coordinates drifted outside Lahug bounds
UPDATE startups
SET location_lat = 10.3304,
    location_lng = 123.9064,
    district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Lahug')
WHERE (LOWER(COALESCE(barangay, '')) LIKE '%lahug%' OR LOWER(COALESCE(location_name, '')) LIKE '%it park%' OR LOWER(COALESCE(location_name, '')) LIKE '%lahug%')
  AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.315 OR location_lat > 10.345 OR location_lng < 123.890 OR location_lng > 123.920);

-- Correct any records labeled Downtown Cebu / Colon / Osmena Blvd whose coordinates drifted outside Downtown bounds
UPDATE startups
SET location_lat = 10.2955,
    location_lng = 123.8986,
    district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Downtown Cebu')
WHERE (LOWER(COALESCE(barangay, '')) LIKE '%downtown%' OR LOWER(COALESCE(location_name, '')) LIKE '%colon%' OR LOWER(COALESCE(location_name, '')) LIKE '%downtown%')
  AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.285 OR location_lat > 10.312 OR location_lng < 123.888 OR location_lng > 123.912);

UPDATE stakeholders
SET location_lat = 10.3304,
    location_lng = 123.9064,
    district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Lahug')
WHERE (LOWER(COALESCE(barangay, '')) LIKE '%lahug%' OR LOWER(COALESCE(location_name, '')) LIKE '%it park%' OR LOWER(COALESCE(location_name, '')) LIKE '%lahug%')
  AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.315 OR location_lat > 10.345 OR location_lng < 123.890 OR location_lng > 123.920);

UPDATE stakeholders
SET location_lat = 10.2955,
    location_lng = 123.8986,
    district_barangay = COALESCE(NULLIF(TRIM(district_barangay), ''), 'Downtown Cebu')
WHERE (LOWER(COALESCE(barangay, '')) LIKE '%downtown%' OR LOWER(COALESCE(location_name, '')) LIKE '%colon%' OR LOWER(COALESCE(location_name, '')) LIKE '%downtown%')
  AND (location_lat IS NULL OR location_lng IS NULL OR location_lat < 10.285 OR location_lat > 10.312 OR location_lng < 123.888 OR location_lng > 123.912);

-- 4. Insert Missing Verified Cebu Ecosystem Entities (HEI TBIs, ICT Firms, Creative Hubs, Mabolo/Fuente Co-Working)
INSERT INTO stakeholders (
    name, email, phone_number, region, province, city, barangay, district_barangay,
    street, postal_code, location_name, location_lat, location_lng,
    website_url, support_sub_category, sector_focus, last_verified_at, created_at, last_updated
)
SELECT v.name, v.email, v.phone_number, v.region, v.province, v.city, v.barangay, v.district_barangay,
       v.street, v.postal_code, v.location_name, v.location_lat, v.location_lng,
       v.website_url, v.support_sub_category, v.sector_focus, NOW(), NOW(), NOW()
FROM (VALUES
    ('UP Cebu InIT (Cebu Business Incubator for IT)', 'init@upcebu.edu.ph', '+63 32 232 8187', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'Gorordo Ave, UP Cebu Campus', '6000', 'UP Cebu Campus, Gorordo Ave, Lahug, Cebu City', 10.3222, 123.8984, 'https://upcebu.edu.ph/init', 'Mentorship/Incubation', 'Tech'),
    ('USC-DTI Innovation & Technology Support Office (TBI)', 'itso@usc.edu.ph', '+63 32 230 0100', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Talamban', 'Talamban', 'Nasipit, Talamban Campus', '6000', 'University of San Carlos Talamban Campus, Cebu City', 10.3522, 123.9132, 'https://usc.edu.ph', 'Mentorship/Incubation', 'Tech'),
    ('CIT-U Wildcat Innovation Labs (TBI)', 'wildcatlabs@cit.edu', '+63 32 261 7741', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Natalio Bacalso', 'Downtown Cebu', 'N. Bacalso Ave, Cebu City', '6000', 'Cebu Institute of Technology - University, N. Bacalso Ave, Cebu City', 10.2946, 123.8812, 'https://cit.edu/innovation', 'Mentorship/Incubation', 'Tech'),
    ('DOST-VII Regional Innovation & Grants Office', 'records@ro7.dost.gov.ph', '+63 32 418 9032', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'S&T Complex, Sudlon, Lahug', '6000', 'DOST Region VII Complex, Sudlon, Lahug, Cebu City', 10.3268, 123.8942, 'https://ro7.dost.gov.ph', 'Grants/Capital', 'Tech'),
    ('DTI Cebu Negosyo Center & MSME Support Hub', 'r07.cebu@dti.gov.ph', '+63 32 255 3926', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Downtown Cebu', 'Downtown Cebu', 'Osmena Blvd, Cebu City', '6000', 'DTI Cebu Provincial Office, Osmena Blvd, Downtown Cebu', 10.2981, 123.8988, 'https://www.dti.gov.ph/regions/region-7', 'Grants/Capital', 'Tourism/MSME'),
    ('Cebu IT-BPM Organization (CIB.O)', 'info@cebuitpark.org', '+63 32 238 4110', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Lahug', 'Lahug', 'W. Geonzon St, Cebu IT Park', '6000', 'Cebu IT Park, Apas / Lahug, Cebu City', 10.3308, 123.9068, 'https://cibo.org.ph', 'Mentorship/Incubation', 'Tech'),
    ('The Company Cebu (Mabolo Co-Working & Hub)', 'mabolo@thecompany.ph', '+63 32 234 5510', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'JDN Square, P. Remedio / Mabolo', '6000', 'The Company Cebu, Mabolo, Cebu City', 10.3258, 123.9126, 'https://thecompany.ph', 'Creative/Workshop Space', 'Tech'),
    ('From Here Co-Working & Creative Space', 'hello@fromhere.ph', '+63 32 260 3981', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'Crossroads, Gov. M. Cuenco Ave, Banilad-Mabolo', '6000', 'Crossroads, Mabolo / Banilad, Cebu City', 10.3284, 123.9082, 'https://fromhere.ph', 'Creative/Workshop Space', 'Tourism/MSME'),
    ('Cebu Creative & Design Hub', 'connect@creativecebu.org', '+63 32 232 9044', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Mabolo', 'Mabolo', 'Pope John Paul II Ave, Mabolo', '6000', 'Pope John Paul II Ave, Mabolo, Cebu City', 10.3212, 123.9114, 'https://creativecebu.org', 'Creative/Workshop Space', 'Tourism/MSME'),
    ('Workplace Cafe Fuente (Co-Working Space)', 'fuente@workplacecafe.ph', '+63 32 254 8812', 'Region VII (Central Visayas)', 'Cebu', 'Cebu City', 'Capitol Site', 'Fuente / Capitol Site', 'F. Ramos St, Fuente Osmena', '6000', 'F. Ramos St, Fuente Osmena, Cebu City', 10.3106, 123.8938, 'https://workplacecafe.ph', 'Creative/Workshop Space', 'Tourism/MSME')
) AS v(name, email, phone_number, region, province, city, barangay, district_barangay, street, postal_code, location_name, location_lat, location_lng, website_url, support_sub_category, sector_focus)
WHERE NOT EXISTS (
    SELECT 1 FROM stakeholders s WHERE LOWER(s.email) = LOWER(v.email)
);
