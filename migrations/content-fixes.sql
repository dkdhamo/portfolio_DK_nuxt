-- REVIEW BEFORE RUNNING. Content corrections for the live database.
-- Nothing in the app runs this file. Take a backup first (turso db shell <name> .dump > backup.sql).

-- 1. Project screenshots are swapped. The VR project shows the fashion store,
--    and the store shows a college page. Safe to run as is: it only replaces the known wrong values.
UPDATE projects SET images = '["/img/Screenshot (667)-cropped.png"]'
 WHERE slug = 'ar-vr-foundation-website'
   AND images = '["/img/Screenshot (667)-cropped.png","/img/Screenshot (668)-cropped.png"]';
UPDATE projects SET images = '["/img/Screenshot (671)-cropped.png","/img/Screenshot (668)-cropped.png"]'
 WHERE slug = 'multi-vendor-ecommerce'
   AND images = '["/img/Screenshot (671)-cropped.png","/img/Screenshot (699)-cropped.png"]';

-- 2. Start date. The site says Aug 2023, the resume says May 2024. Uncomment only if the resume is right.
-- UPDATE experience SET year = 'May 2024 – May 2025'
--  WHERE company LIKE 'Codingmart%' AND year = 'Aug 2023 – May 2025';
