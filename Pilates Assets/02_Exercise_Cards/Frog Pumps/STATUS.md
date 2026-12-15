# Frog Pumps — STATUS

Status: HOTOVO

## Assets

- EXERCISE_REFERENCE: není uložená v MASTER balíčku
- START: frog_pumps_start_v03.png — SCHVÁLENO; SHA-256 `e3b920e15f9467ddf8b574e866d0ff6a582d901e312b5792c3c928dae9957dcd`
- HERO: frog_pumps_hero_v03.png — SCHVÁLENO; SHA-256 `bc810e45110ad248b01a189e54716bb37ac93884c48e0800cc4d1843913acedc`
- END: přesně START v03 / bez samostatného END PNG — SCHVÁLENO
- GUIDE CARD: frog_pumps_guide_card_v01.png — aktualizováno na SOURCE v03; SHA-256 `4c7b7b140c49871b0acb7d418a6fba573c048c0fb2a2176e186af358056c36e4`
- STEP BY STEP: frog_pumps_step_by_step_v01.png — aktualizováno na SOURCE v03; SHA-256 `582e0566639c95ffcafdab2555a4c27365b631608fd0c635705f4deb72d026f3`
- EXPORT: SCHVÁLENO
- QA: SCHVÁLENO
- APP: NASAZENO pod kanonickým ID `frog`
- MP4: `Moovka_Frog_Pumps_START_HERO_START_preview.mp4` — SCHVÁLENO / RUNTIME NASAZENO; 554 990 B; SHA-256 `0108561bb53a1bf752b3808a323b2f2783b5a4b49870212764f142647eb458da`
- MUSCLE CARD: `../_Muscle_Cards/glutes_primary_hamstrings_core_secondary_muscles_v01.png` — SCHVÁLENO; PRIMARY A11, SECONDARY A14 + A01; SHA-256 `07e769d2c83c5c565bacdd491fe2e2fc519fe03381fc53a384e004383c5ad1e4`

## Workflow

START → HERO → START

## Notes

START a HERO byly nahrazeny ručně schválenými v03 source obrázky v rozměru 1536 × 1024 px. START zobrazuje pánev dole, spojené plosky chodidel a otevřená kolena. HERO zobrazuje nízké kontrolované zvednutí pánve při stažených žebrech a bez vysokého klasického mostu. END používá přesně START v03 bez samostatného PNG. Guide Card a Step by Step v01 byly přegenerovány ze sekvence START → HERO → START. Aplikace používá nové v03 assety přes kanonické ID `frog`; program, dávky ani workout logika nebyly měněny.

Schválená MP4 smyčka je od 2026-12-15 napojená přes společný
`workoutExerciseVideoSources`. Používá stejný autoplay/muted/loop/playsinline
mechanismus a HERO fallback jako ostatní animované cviky. Video nebylo tímto
nasazením upraveno.
