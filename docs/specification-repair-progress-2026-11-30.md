# Specification repair progress: 2026-11-30

Reviewed the current public snapshot of 211 cards from the earlier content queue. Applied 172 explicit label or exact duplicate repairs across 101 distinct cards. No numbers or units were inferred by these common import rules. Ambiguous fragments, conflicting values and manual protections are retained. New imports and previews share the same rules.

The 101-row operation is `spec-label-repairs-20261130`. It has 101 private full-row backups. Read-back checks and a separate full-row database comparison confirmed only specifications changed and the existing protection marks were preserved.

Two manufacturer follow-ups are included in those same 101 cards:

- [Canon MF754Cdw II](canon-mf754ii-verification-2026-11-30.md): 14 fields and its description corrected, with one further full-row backup.
- Panasonic IDs 378–381, SKUs PT-FRQ50BE, PT-FRQ50WE, PT-FRQ60BE and PT-FRQ60WE: the invalid diagonal `9 aspect ratio` was replaced with `40–300″`. [Panasonic's official FRQ60/FRQ50 specifications](https://docs.connect.panasonic.com/projector//products/frq60/spec/) explicitly separate the screen diagonal from the DLP panel size and 16:9 aspect ratio. Operation `panasonic-frq-diagonal-20261130` has four full-row backups. Only the diagonal and its review protection changed; descriptions, photos and commercial data were preserved.

All 25 related checks passed. Each actual dataset was applied and restored in a local database with the live trigger definitions before the production write. Actual browser checks confirmed repaired labels, Canon's qualified scanning rates/999 copies, and Panasonic's corrected diagonal. Public read-back covered all 211 queued cards and the six deployed import assets.

There are still structurally flagged fields in 191 cards. This count includes partly improved cards; repaired labels do not certify the accuracy of every remaining supplier value. These require further source review. The next audit must use the post-repair state rather than reuse the old before snapshots.
