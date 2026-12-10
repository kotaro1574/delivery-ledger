ALTER TABLE entry_details ADD COLUMN platform TEXT;

UPDATE entry_details SET platform = 'uber' WHERE kind = 'income';
