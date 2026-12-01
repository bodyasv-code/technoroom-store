# Canon office content: manufacturer batch, 2026-11-30

Applied to 17 exact SKU/model identities. Each table was curated from the manufacturer's Ukrainian detailed specification rows, with a concise Ukrainian description. The batch contains 300 structured fields. Photos and all commercial data were preserved.

| ID | SKU | Model and primary source |
| --- | --- | --- |
| 4345 | 6169C007 | [MAXIFY GX1040](https://www.canon.ua/printers/maxify-gx1040/specifications/) |
| 4346 | 6171C007 | [MAXIFY GX2040](https://www.canon.ua/printers/maxify-gx2040/specifications/) |
| 4347 | 5777C009 | [MAXIFY GX3040](https://www.canon.ua/printers/maxify-gx3040/specifications/) |
| 4348 | 5779C009 | [MAXIFY GX4040](https://www.canon.ua/printers/maxify-gx4040/specifications/) |
| 4349 | 6882C009 | [MAXIFY GX6140](https://www.canon.ua/printers/maxify-gx6140/specifications/) |
| 4350 | 6880C009 | [MAXIFY GX7140](https://www.canon.ua/printers/maxify-gx7140/specifications/) |
| 4351 | 6672C039 | [PIXMA E3640](https://www.canon.ua/printers/pixma-e3640/specifications/) |
| 4352 | 2313C009 | [PIXMA G2410](https://www.canon.ua/printers/pixma-g2410/specifications/) |
| 4353 | 2313C053 | [PIXMA G2416](https://www.canon.ua/printers/pixma-g2416/specifications/) |
| 4354 | 5804C009 | [PIXMA G2470](https://www.canon.ua/printers/pixma-g2470/specifications/) |
| 4355 | 2315C009 | [PIXMA G3410](https://www.canon.ua/printers/pixma-g3410/specifications/) |
| 4357 | 6708C009 | [PIXMA G3480](https://www.canon.ua/printers/pixma-g3480/specifications/) |
| 4358 | 4620C009 | [PIXMA G640](https://www.canon.ua/printers/pixma-g640/specifications/) |
| 4359 | 3111C009 | [PIXMA GM4040](https://www.canon.ua/printers/pixma-gm4040/specifications/) |
| 4361 | 0727C067 | [PIXMA MG2541S](https://www.canon.ua/printers/pixma-mg2541s/specifications/) |
| 4363 | 6256C007 | [PIXMA TS7640i](https://www.canon.ua/printers/pixma-ts7640i/specifications/) |
| 4379 | 2314C009 | [PIXMA G1410](https://www.canon.ua/printers/pixma-g1410/specifications/) |

The preparation helper checks the official host, exact model title, explicit detailed rows, print/scan context and rate units. It omits unresolved measurements and rejects conflicting or ambiguous counts. Where the Ukrainian site translates ipm into inches/minute, the same exact model on Canon Europe corroborates the numeric value and unit before publishing images/minute. The GM4040's optional colour configuration remains explicit. Wired and wireless rows are combined; the parser does not rely solely on the USB interface row.

Descriptions, selected fields and deleted supplier fragment names are protected through the existing private review registry. This is a preparation/review helper; it does not introduce a scheduled scraper or an automatic admin enrichment button. Ordinary supplier price imports retain their existing commercial update behavior.

The current operation is `canon-office-manufacturer-v2-20261130`, with 17 full-row backups. Its predecessor `canon-office-manufacturer-20261130` was restored and replaced atomically after the live check exposed separate Wi-Fi rows. Do not run the predecessor's apply or restore scripts against the final state. The current guarded restore returns the original pre-batch content while preserving subsequent unrelated changes.

All 32 related checks passed. The actual 17-row data set was applied and restored locally with live trigger definitions; the atomic replacement was also simulated. Reimport preview checks covered all 17 cards. Public read-back covered the 191-card queue and matched all 17 final tables, descriptions and protection marks. The database's independent full-row comparison returned `17 / true / true` for backup count, unapproved-field preservation and description protection. Live Chrome checks covered G3480 and GM4040.

Remaining review work:

Update, 2026-12-01: five of the six source questions below were resolved in the [Canon follow-up](canon-confirmed-fields-2026-12-01.md). E3640's colour speed unit remains open. The list below records the original batch's state on November 30.

- 174 cards still have structural flags.
- Six source questions remain within this batch: duplex mode for GX1040/GX2040/GX3040/GX4040 (the detailed source gives paper formats without mode), E3640 colour speed unit, and MG2541S connectivity (no explicit detailed source row). The four duplex fields display `Режим уточнюється`; the other unsupported fields are omitted. Their separate review records must be retained even though the malformed-row checks now pass.
- Four initially attempted Ukrainian URLs returned 404: G3470, E414, LiDE 300 and LiDE 400. This is not proof that official documentation is unavailable; those models remain queued for other official sources.
