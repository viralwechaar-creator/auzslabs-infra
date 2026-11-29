-- New section type: a grid of collection tiles (picture + name), so a home page can be built from sections.
-- Additive only: nothing existing changes. Rollback: delete from sfx_section_types where type='collection_list';
insert into sfx_section_types (type, label, description, position, settings, block_types, max_blocks, layout) values
('collection_list', 'Collection list', 'Tiles for your collections, each with a picture and name.', 75,
  '[{"id":"heading","type":"text","label":"Heading"},{"id":"count","type":"select","label":"Collections to show","options":[["3","3"],["4","4"],["6","6"],["8","8"]],"default":"4"}]'::jsonb, null, 12, true)
on conflict (type) do nothing;
