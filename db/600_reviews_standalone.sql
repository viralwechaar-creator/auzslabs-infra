-- AUZsReviews standalone (24 Dec 2026, owner direction: "don't wire AUZsReviews
-- with other AUZslab apps, keep it separate").
-- Removed coupling: auto-ask after a POS bill (db/541 trigger on wa_outbox
-- invoice_link). AUZsReviews no longer reads POS/billing events; customers are
-- asked via its own review link / QR / Google connect only.
-- Kept shared (needed for selling): account/login + tenant, admin app-access
-- control (tenant_settings.features.reviews), notifications table scoped to
-- rev_* types in the bell (db/593). Own plan tiers (db/598), own settings
-- (rev_settings), own data (rev_* tables) were already separate.
-- No data deleted: rev_asks history and auto_ask columns stay, switched off.
-- Rollback: re-apply db/541 trigger + set auto_ask back per tenant.

drop trigger if exists wa_outbox_review_ask on wa_outbox;
update rev_settings set auto_ask = false where auto_ask;
