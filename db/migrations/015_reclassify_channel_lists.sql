-- Channel-list and archive files that were imported as firmware are reclassified:
-- channel lists become channel_files rows, archives leave the published firmware list.

INSERT INTO channel_files (stored_file_id, receiver_id, title_ar, title_en, version, kind, updated_on, status, import_key, source_scope, provenance)
SELECT f.stored_file_id, f.receiver_id, NULL,
       coalesce(r.commercial_name_en, 'Receiver') || ' channel list',
       NULL, 'device_specific', f.release_date, 'published',
       f.import_key || '-reclassified', f.source_scope,
       jsonb_build_object('note', 'Channel list file that was published in the firmware section of the source page; reclassified as a channel list.',
                          'source_kind', 'official_download_page', 'redistribution_ok', true)
FROM firmware_files f
JOIN receivers r ON r.id = f.receiver_id
JOIN stored_files sf ON sf.id = f.stored_file_id
WHERE f.deleted_at IS NULL
  AND sf.original_filename ~* 'liste?[_ ]?ch|channels?[_ ]lis|list[_ ]?canaux|liste[_ ]?canaux|list[_ ]?channel'
  AND NOT EXISTS (SELECT 1 FROM channel_files c WHERE c.stored_file_id = f.stored_file_id AND c.deleted_at IS NULL);

UPDATE firmware_files f SET status = 'review', updated_at = now()
FROM stored_files sf
WHERE sf.id = f.stored_file_id AND f.deleted_at IS NULL AND f.status = 'published'
  AND (sf.original_filename ~* 'liste?[_ ]?ch|channels?[_ ]lis|list[_ ]?canaux|liste[_ ]?canaux|list[_ ]?channel|archive');
