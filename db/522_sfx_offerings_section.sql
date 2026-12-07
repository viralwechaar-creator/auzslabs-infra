-- Online manager for service businesses, step 1: an adaptive "Classes and services" section.
-- One theme block that shows what the connected business actually offers: dance classes (AUZsDance batches)
-- or salon-style services, and lets a visitor book. No new tables: it reads the business systems through their
-- own public functions (public_dance_studio, public_salon_page). Existing sections and shops are untouched.
-- Rollback: delete from sfx_section_types where type = 'offerings';
insert into sfx_section_types (type, label, description, position, settings, block_types, max_blocks, layout) values
('offerings', 'Classes and services', 'Shows what your business offers (classes from AUZsDance, or services from your salon menu) with a Book button. It fills itself in from your business system.', 160,
  '[{"id":"heading","type":"text","label":"Heading"},
    {"id":"note","type":"textarea","label":"Short note under the heading"},
    {"id":"button","type":"text","label":"Button text","default":"Book now"},
    {"id":"count","type":"select","label":"How many to show","options":[["3","3"],["6","6"],["9","9"],["12","12"]],"default":"6"}]',
  '[]', 1, true)
on conflict (type) do nothing;
