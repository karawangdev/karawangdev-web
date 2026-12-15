-- Remove legacy seed/demo simulation events and any orphaned RSVPs
DELETE FROM event_rsvps
WHERE event_id IN (
  SELECT id
  FROM events
  WHERE COALESCE(is_demo, 0) = 1
     OR slug IN (
       'meetup-12-edge-computing',
       'workshop-open-source-pertama',
       'meetup-11-typescript-api'
     )
);

DELETE FROM events
WHERE COALESCE(is_demo, 0) = 1
   OR slug IN (
     'meetup-12-edge-computing',
     'workshop-open-source-pertama',
     'meetup-11-typescript-api'
   );
