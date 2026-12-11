# MOOVKA — Muscle Card audit export pro ChatGPT

Stav k: 2026-12-11

Tento balíček je pouze podklad pro společné anatomické schválení. Nemění
runtime mapování, lifecycle, program, Spešly ani obrazové assety.

## Obsah

- `DOCUMENTS/MASTER_ANATOMY.md` — aktuální canonical anatomická autorita.
- `DOCUMENTS/MUSCLE_CARD_PROFILE_AUDIT.md` — aktuální profily a runtime
  conformance audit.
- `MUSCLE_CARDS_FULL_RES/` — všech 14 fyzicky existujících Muscle Card PNG v
  původním rozlišení.
- `PREVIEWS/MUSCLE_CARDS_CONTACT_SHEET.png` — společný náhled všech 14 karet.
- `MUSCLE_CARD_INVENTORY.md` — fyzická inventura, runtime použití a approval.
- `MISSING_UNIQUE_COMBINATIONS.md` — 34 skutečně unikátních chybějících
  PRIMARY/SECONDARY profilů a vysvětlení dřívějšího počtu 35.
- `UNPROFILED_ACTIVE_EXERCISES.md` — 12 novějších ACTIVE cviků, pro které
  canonical anatomický profil zatím nebyl schválen.
- `CHATGPT_REVIEW_PROMPT.md` — stručné zadání pro navazující schvalovací chat.

## Důležité rozlišení

Runtime má platnou Muscle Card cestu pro 63/63 ACTIVE cviků. To není totéž jako
anatomická shoda. Původní authoritative audit obsahuje 51 profilů; přesně
odpovídají dvě aktuální runtime mapování, u `frog` přesná karta existuje, ale
není přiřazená, a 48 přiřazení je významově neúplných nebo příliš širokých.

Dříve uváděný počet 35 vznikl přičtením Tabletop Crunch k 34 chybějícím
profilům původního auditu. Při deduplikaci se potvrdilo, že Tabletop Crunch má
stejný profil A01 PRIMARY / A02 SECONDARY jako `revcrunch`. Výsledkem je proto
**34 skutečně unikátních kombinací pro 52 profilovaných cviků**, nikoli 35.
Seznam nezahrnuje 12 novějších ACTIVE cviků, protože jejich anatomické profily
se teprve musí schválit.
