-- Bailamos is a design preview only (like BrewCo and June): no longer an installable theme. Existing installs, if any, are untouched.
-- Rollback: update sfx_themes set status = 'approved' where slug = 'bailamos';
update sfx_themes set status = 'delisted' where slug = 'bailamos';
