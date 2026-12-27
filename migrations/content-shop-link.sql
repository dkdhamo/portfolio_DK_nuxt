-- REVIEW BEFORE RUNNING. Content correction for the live database.
-- Nothing in the app runs this file. Take a backup first (turso db shell <name> .dump > backup.sql).

-- The address of the online shop no longer exists, so its "Visit" button leads to an error.
-- This removes the link and puts the result in the past tense.
-- It only replaces the known text, so anything you changed since stays as it is. Running it twice is safe.
UPDATE projects SET preview_url = ''
 WHERE slug = 'multi-vendor-ecommerce'
   AND preview_url = 'https://desisinusa.net/';
UPDATE projects SET outcome = 'It ran in production as a live storefront, with multiple sellers onboarded and managing their own listings.'
 WHERE slug = 'multi-vendor-ecommerce'
   AND outcome = 'Running in production as a live storefront with multiple sellers onboarded and managing their own listings.';
