INSERT INTO printing_houses (code, company_name, tax_code, address, operational_status, priority_level, verification_status, pricing_level, payment_terms_notes, is_deleted, created_at, updated_at) VALUES 
('PH-001', 'SwiftPOD', 'TAX-101', '123 Main St, New York, NY', 'active', 'high', 'verified', 'standard', 'Net 30', false, now(), now()),
('PH-002', 'Dreamship', 'TAX-102', '456 Market St, San Francisco, CA', 'active', 'high', 'verified', 'premium', 'Net 15', false, now(), now()),
('PH-003', 'Merchize', 'TAX-103', '789 Tech Blvd, Austin, TX', 'active', 'normal', 'pending_audit', 'economy', 'Net 45', false, now(), now()),
('PH-004', 'LENFUL', 'TAX-104', '321 Industry Way, Chicago, IL', 'suspended', 'low', 'unverified', 'standard', 'Prepaid only', false, now(), now()),
('PH-005', 'FalconPrint-Fulfillment', 'TAX-105', '654 Print Ave, Denver, CO', 'active', 'normal', 'verified', 'standard', 'Net 30', false, now(), now()),
('PH-006', 'FlashPOD', 'TAX-106', '987 Express Rd, Seattle, WA', 'active', 'high', 'verified', 'economy', 'Net 15', false, now(), now()),
('PH-007', 'Zootpop', 'TAX-107', '147 Printway Ln, Miami, FL', 'active', 'low', 'unverified', 'premium', 'Net 30', false, now(), now()),
('PH-008', 'Printway', 'TAX-108', '258 Quality Cir, Boston, MA', 'inactive', 'normal', 'pending_audit', 'standard', 'Net 60', false, now(), now()),
('PH-009', 'CustomCat', 'TAX-109', '369 Value St, Dallas, TX', 'active', 'normal', 'verified', 'economy', 'Net 30', false, now(), now()),
('PH-010', 'Gooten', 'TAX-110', '741 Premium Blvd, Atlanta, GA', 'active', 'high', 'verified', 'premium', 'Net 15', false, now(), now());

-- Contacts
INSERT INTO printing_house_contacts (printing_house_id, type, value, is_primary, created_at, updated_at)
SELECT id, 'email', 'contact@' || lower(REPLACE(company_name, ' ', '')) || '.com', true, now(), now() FROM printing_houses;

-- Persons
INSERT INTO printing_house_persons (printing_house_id, full_name, role_title, created_at, updated_at)
SELECT id, 'Manager of ' || company_name, 'Account Manager', now(), now() FROM printing_houses;
