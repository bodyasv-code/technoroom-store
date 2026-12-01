# Canon source follow-up, 2026-12-01

Resolved five of the six source questions left by the November 30 batch. Operation `canon-confirmed-fields-20261201` has five full-row backups. Four MAXIFY cards now explicitly show automatic duplex; PIXMA MG2541S has USB in its specifications and Ukrainian description.

| ID | SKU | Model | Official evidence |
| --- | --- | --- | --- |
| 4345 | 6169C007 | GX1040 | [GX1000 covered models](https://ij.manual.canon/ij/webmanual/Manual/All/GX1000%20series/EN/CNT/Top.html), [automatic duplex in ECO settings](https://ij.manual.canon/ij/webmanual/Manual/All/GX1000%20series/EN/UG/ug-182.html?return=1) |
| 4346 | 6171C007 | GX2040 | [GX2000 covered models](https://ij.manual.canon/ij/webmanual/Manual/All/GX2000%20series/EN/CNT/Top.html), [automatic duplex instructions](https://ij.manual.canon/ij/webmanual/PrinterDriver/W/GX2000%20series/CO/EN/PPG/dg-c_duplex.html) |
| 4347 | 5777C009 | GX3040 | [GX3000 covered models](https://ij.manual.canon/ij/webmanual/Manual/All/GX3000%20series/EN/CNT/Top.html), [automatic duplex instructions](https://ij.manual.canon/ij/webmanual/PrinterDriver/W/GX3000%20series/1.0/EN/PPG/dg-c_duplex.html) |
| 4348 | 5779C009 | GX4040 | [GX4000 covered models](https://ij.manual.canon/ij/webmanual/Manual/All/GX4000%20series/EN/CNT/Top.html), [automatic duplex troubleshooting](https://ij.manual.canon/ij/webmanual/Manual/All/GX4000%20series/EN/NTR/ntr_t_03_08.html) |
| 4361 | 0727C067 | MG2541S | [Official Canon store: USB connection](https://acc-sfcc-service.canon-europe.com/0727C071/0727C071.html) |

The duplex evidence is paired with Canon's explicit list of models covered by each manual. The MG2541S store page has the same exact hardware model with a different regional retail SKU; it is used solely to confirm USB connectivity. No bundle, warranty, price or availability information is transferred.

The repair builder now accepts an `existingOperation` for a follow-up to an already reviewed card. It locks and verifies the original enrollment's identity, operation, source, protected keys and description flag. Apply and restore leave that enrollment unchanged. Changed specification keys must already be protected; deleted supplier fragment names remain protected. No live trigger or security policy was changed.

All five apply/restore plans were simulated with actual card snapshots and live trigger definitions. Reimport previews preserved the changes. All 26 focused tests passed. An independent production comparison returned `5 / true / true`: all five rows were backed up, unrelated fields were preserved, and the original review metadata was retained. Public read-back covered 180 cards and matched all five planned specifications, descriptions and protection marks. Live browser checks covered GX1040 and MG2541S.

PIXMA E3640 (ID 4351, SKU 6672C039) remains unresolved: the Ukrainian specification labels its colour speed as inches/minute. The numeric value alone does not establish an images/minute unit. That unsupported field remains omitted pending exact-model authoritative evidence. The structural review queue still contains 174 cards and remains separate from this source question.
