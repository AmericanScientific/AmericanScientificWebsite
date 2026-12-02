-- Migration 0009: kit component lines on products.
--
-- Apply:  npx wrangler d1 execute amsci-catalog --local  --file=db/migrations/0009_kit_members.sql
--         npx wrangler d1 execute amsci-catalog --remote --file=db/migrations/0009_kit_members.sql
--
-- Apply BEFORE deploying the sync Worker that writes this column, or its upserts fail.
-- Remote D1 rejects raw BEGIN/COMMIT in --file scripts, so none here.
--
-- Classroom Packs are NetSuite Kit items. Their contents (component SKU + qty)
-- come from NetSuite `itemmember` at sync time and are stored here as a JSON
-- array of {internalId, sku, qty}, so the storefront never hardcodes kit
-- quantities. '[]' for every non-kit item.

ALTER TABLE products ADD COLUMN members TEXT NOT NULL DEFAULT '[]';
