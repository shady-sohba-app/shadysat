# SHADY SAT dataset import spec (v1)

Deliver one JSON file per type, UTF-8, each a JSON array. Never invent a value. If unknown, use null (or omit an optional field). Every row needs `provenance`.

## provenance (required on every row, object)
- source_url (string, required): the exact public page the data came from
- source_kind (string, required): one of "manufacturer_official", "official_download_page", "licensed", "user_library"
- retrieved_at (string, required): ISO 8601 date-time
- redistribution_ok (boolean, required): true only if the page clearly allows redistribution or public download. If false or unclear, the importer stores metadata only and no file.
- note (string, optional)
Source names are never shown to visitors. They are kept for the admin only.

## manufacturers.json
- key (string, required): unique id in the dataset, e.g. "starsat"
- name_en (string, required), name_ar (string, optional)
- website (string, optional)
- country (string, optional)

## models.json
- key (string, required, unique): e.g. "starsat-2000-hd-extreme"
- manufacturer_key (string, required, must exist in manufacturers.json)
- name_en (string, required), name_ar (string, optional)
- type (string, optional): one of "hd","sd","4k","android","iptv","other"
- chipset (string, optional)
- specs (object, optional): only facts stated on the source page
- description_en / description_ar (string, optional): only text you can legally reuse, otherwise omit
- provenance (required)

## hardware_versions.json
- key (string, required, unique)
- model_key (string, required)
- label (string, required): e.g. "HW v2", "board 1506LV"
- notes (string, optional)
- provenance (required)

## images.json (one per model)
- model_key (string, required)
- image_url (string, required): direct URL on the official page. The importer fetches it once and stores a copy. No hotlinking.
- alt_en (string, optional)
- license (string, required): licence or usage statement found on the source, or "unknown"
- provenance (required)
Rows with license "unknown" go to the review queue, not straight to publish.

## firmware.json
- key (string, required, unique)
- model_key (string, required)
- hardware_version_key (string, optional): set only if the source states it
- version (string, required): exactly as the source writes it
- release_date (string, optional, YYYY-MM-DD)
- file_name (string, required)
- download_url (string, required): direct public file URL
- size_bytes (integer, optional): only if the server reports it
- sha256 (string, optional): only if published or computed after download
- changelog_en / changelog_ar (string, optional)
- provenance (required)

## channel_files.json
- key (string, required, unique)
- title_en (string, required), title_ar (string, optional)
- model_key (string, optional) and/or satellite (string, optional, e.g. "Nilesat 7.0W")
- format (string, optional): e.g. "enigma2", "usb-bin", "xml"
- file_name, download_url (required), size_bytes (optional), sha256 (optional)
- updated_date (string, optional, YYYY-MM-DD)
- provenance (required)

## Rules
- No compatibility claims unless the source states them (put them in notes with the quote location).
- No files behind login, points or paywalls. No bypassing protections.
- Also send a short report per brand: counts per file, and brands skipped with the reason.
