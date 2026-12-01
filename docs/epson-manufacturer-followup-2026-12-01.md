# Epson remaining five cards, 2026-12-01

Completed the five cards deferred by the [35-card Ukrainian-source pass](epson-manufacturer-repairs-2026-12-01.md). The combined pass now covers all forty Epson cards in that structural queue: 42 malformed rows repaired and 40 concise Ukrainian descriptions. 183 specification keys were changed; 195 reviewed/deleted keys are protected. Unchanged sibling fields remain unreviewed.

| ID | Local SKU | Official model source | Matching scope |
| --- | --- | --- | --- |
| 4467 | C11CE05403 | [WF-100W](https://asm.epson.eu/mt_MT/products/printers/inkjet/microbusiness/workforce-wf-100w/p/13761) | Exact SKU present |
| 4491 | C51CA63100 | [LW-700](https://www.epson.eu/en_EU/products/printers/label-makers/both-remote-and-pc-connected/labelworks-lw-700-%28qwerty-continental-ac-adapter%29/p/12377) | Same exact hardware model; regional package differs |
| 4502 | B11B204231 | [DS-60000](https://www.epson.eu/en_EU/products/scanners/document-scanner/epson-workforce-ds-60000/p/11455) | Same exact hardware model; regional package differs |
| 4506 | B11B205231 | [DS-6500](https://www.epson.eu/en_EU/products/scanners/document-scanner/epson-workforce-ds-6500/p/11375) | Same exact hardware model; regional package differs |
| 4509 | B11B249401 | [DS-410](https://asm.epson.eu/de_CH/produkte/scanner/dokumentenscanner/workforce-ds-410%3A-kompakter-a4-business-scanner-mit-blattzufuhr%2C-automatischem-dokumenteneinzug-f%C3%BCr-50%C2%A0blatt-und-epson-document-capture-pro-software/p/21765) | Exact SKU present |

The product IDs/SKUs, stock, prices and photos are unchanged. These are content-source matches, not cross-SKU supplier offer merges. DS-60000, DS-6500 and LW-700 have different regional source packages; only explicit hardware facts were transferred. No keyboard layout, adapter bundle, package contents, regional warranty, price or availability was copied. DS-6500N is excluded from DS-6500 matching. LW-700's fixed-length mode is stated without assigning the mixed standalone/software numeric ranges to the wrong mode.

WF-100W now explicitly lists USB 2.0 Micro-B, Wi-Fi and Wi-Fi Direct. DS-60000/DS-6500 show Ethernet as optional, with standard USB 2.0. Scanner optical resolution and duplex labels refer to scanning rather than printing. Only source-confirmed facts and deleted malformed names receive granular review protection.

The follow-up operation is `epson-legacy-fragments-20261201-0`, with five full-row backups and a guarded restore. Its exact snapshots passed local apply/restore and reimport checks using the live trigger definitions. Combined production audit returned `40 / true / true`; public read-back matched every table, description and protection mark. All 25 focused tests passed for the shared preparation/maintenance path. Live checks covered DS-60000, WF-100W and LW-700 in addition to the first pass's examples.

The structural queue is now 134 cards. Separate unresolved source questions remain: Canon E3640 colour-speed units; TM-U220A line-rate units (unsupported supplier speed omitted); DS-1660W's unchanged mixed rate sibling. Absence of structural flags does not certify all other values. The latest local queue is `tmp/content-review-pending-final-20261201.json`.
