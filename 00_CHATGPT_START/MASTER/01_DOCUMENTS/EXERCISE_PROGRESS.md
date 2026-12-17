# EXERCISE PROGRESS — runtime, assety a animace

Aktualizováno: 2026-12-15

Zdroj pravdy: aktuální `data.js`, `exercise-lifecycle.js`, runtime mapy v `app.js` a fyzicky existující soubory v repozitáři. Staré ruční statusy OPEN nebyly přebírány.

## Souhrn lifecycle a assetů

- **ACTIVE: 67**
- **DRAFT: 0**
- **INACTIVE: 7** (`band_pull_apart, banded_frog_pump, bridge_band, calf_raise, standing_hamstring_curl_band, straight_leg_ball_squeeze, swan`)
- ACTIVE START: **67/67**
- ACTIVE HERO: **67/67**
- ACTIVE END: **67/67** (60× reuse START, 7× samostatný END)
- ACTIVE Guide: **67/67**
- ACTIVE Step: **67/67**
- ACTIVE Muscle Card — platná runtime cesta: **67/67**
- ACTIVE Muscle Card — přesná anatomická shoda proti autoritativním profilům:
  **3/52 ověřeno**, **48/52 nesoulad nebo příliš široká karta**, **1/52 má
  přesnou kartu dostupnou, ale chybně přiřazenou**; dalších **12 ACTIVE** cviků
  zatím nemá v `MUSCLE_CARD_PROFILE_AUDIT.md` schválený profil
- ACTIVE MP4: **18/67**

`✓` znamená, že runtime cesta existuje a cílový soubor byl fyzicky nalezen. `✓ reuse` znamená, že END vědomě používá START. Kódy `D25P` nebo `2AP` označují závěrečné protažení dne či Spešlu. Spešly: 1 = Břicho + pas, 2 = Nohy + hýždě, 3 = Horní část těla.

### DRAFT a INACTIVE

| ID | Název | Lifecycle | START | HERO | END | Guide | Step | Muscle | MP4 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| `banded_frog_pump` | Frog Pumps s gumou | INACTIVE | — | — | — | — | — | ✓ | — |
| `band_pull_apart` | Band Pull Apart | INACTIVE | — | — | — | — | — | — | — |
| `bridge_band` | Most s gumou | INACTIVE | — | — | — | — | — | — | — |
| `calf_raise` | Calf Raise | INACTIVE | — | — | — | — | — | — | — |
| `standing_hamstring_curl_band` | Standing Hamstring Curl Band | INACTIVE | — | — | — | — | — | — | — |
| `straight_leg_ball_squeeze` | Straight-Leg Ball Squeeze | INACTIVE | — | — | — | — | — | — | — |
| `swan` | Jemný záklon vleže | INACTIVE | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |

Žádný DRAFT ani INACTIVE cvik není zařazen v aktuálním 30denním programu nebo ve Spešlech.

### Nově dokončené ACTIVE cviky

`double_crunch` a `single_leg_stretch` mají canonical START/HERO, END reuse
START, Guide, Step, knihovní zobrazení, runtime metadata, camera class a
existující schválenou Muscle Card. Nejsou zatím v programu ani Spešlech.
Nezapočítávají se do ACTIVE/DRAFT/INACTIVE.

`tabletop_crunch` má od 2026-12-11 schválené SOURCE
`tabletop_crunch_start.png` a `tabletop_crunch_hero.png` (oba 1536×1024 RGB),
hotový Guide 780×1688 RGB a Step 780×2280 RGB. END je plánovaný jako reuse
START. Optimalizovaný HERO WebP je připraven jako
`_Library_Thumbnails/tabletop_crunch.webp`. Cvik je od 2026-12-15 ACTIVE,
zobrazuje se v Knihovně, používá runtime sekvenci START → HERO → START a
schválenou Muscle Card `core_primary_obliques_secondary_muscles_v01.png` s
profilem A01 PRIMARY / A02 SECONDARY. MP4 zatím nemá a není zařazen v
30denním programu ani ve Spešlech.

## Audit animací 67 ACTIVE cviků

Klasifikace:

- **A — hotová MP4 animace:** MP4 je runtime namapované a fyzicky existuje.
- **B — dynamický cvik bez MP4:** pohyb je podstatou dávky; animace je vhodná.
- **C — statický cvik:** dávka je výdrž v jedné poloze; MP4 není potřebná.
- **D — protažení a mobilita:** rozděleno na dynamické provedení, kde animace pomůže, a statickou výdrž, kde MP4 není potřebná.

### A. Hotová MP4 animace — 18

| ID | Zobrazovaný název | START | HERO | END | Guide | Step | Muscle | MP4 | 30denní program | Spešly | Použití celkem | Priorita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| `rdl` | Rumunský mrtvý tah | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 6× (D1, D8, D11, D18, D22, D29) | 2× (2B, 2C) | 8 | HOTOVO |
| `row` | Přítahy činek v předklonu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 5× (D3, D10, D17, D24, D29) | 3× (3A, 3B, 3C) | 8 | HOTOVO |
| `donkey` | Zanožování v kleku | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D5, D19, D26, D29) | 2× (2A, 2C) | 6 | HOTOVO |
| `hydrant` | Fire Hydrant | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D1, D12, D22, D25) | 1× (2A) | 5 | HOTOVO |
| `press` | Tlaky s činkami nad hlavu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 3× (D3, D17, D24) | 2× (3A, 3B) | 5 | HOTOVO |
| `sideleg` | Unožování vleže na boku | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 2× (D5, D26) | 2× (2A, 2C) | 4 | HOTOVO |
| `rainbow` | Zanožování do oblouku | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 2× (D5, D15) | 2× (2A, 2C) | 4 | HOTOVO |
| `bird` | Bird Dog | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D3, D4, D10, D25) | 2× (1B, 3B) | 6 | HOTOVO |
| `clam` | Clamshell | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 3× (D4, D12, D19) | 1× (2A) | 4 | HOTOVO |
| `deadbug` | Dead Bug | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 3× (D16, D27, D29) | 1× (1A) | 4 | HOTOVO |
| `chest_fly` | Rozpažování s činkami vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D3, D11, D17, D30) | 1× (3A) | 5 | HOTOVO |
| `chest_press` | Tlaky s činkami vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 5× (D4, D10, D18, D24, D25) | 2× (3A, 3C) | 7 | HOTOVO |
| `dumbbell_pullover` | Pullover s činkou | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 3× (D4, D11, D25) | 3× (3A, 3B, 3C) | 6 | HOTOVO |
| `standing_side_bend` | Úklony do stran ve stoje | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 1× (D30) | 1× (1B) | 2 | HOTOVO |
| `frog` | Frog Pumps | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 3× (D5, D19, D26) | 2× (2A, 2C) | 5 | HOTOVO |
| `heeltaps` | Dotyky pat | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D6, D16, D23, D30) | 2× (1A, 1C) | 6 | HOTOVO |
| `hip` | Most | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 4× (D1, D12, D19, D29) | 1× (2A) | 5 | HOTOVO |
| `plie` | Plié dřep | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | ✓ | 6× (D1, D5, D8, D15, D18, D30) | 2× (2B, 2C) | 8 | HOTOVO |

### B. Dynamické cviky bez MP4 — 34

| ID | Zobrazovaný název | START | HERO | END | Guide | Step | Muscle | MP4 | 30denní program | Spešly | Použití celkem | Priorita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| `russian` | Rotace trupu v sedu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D9, D23) | 2× (1A, 1B) | 4 | VYSOKÁ |
| `standing_oblique` | Boční zkracovačky ve stoji | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | 2× (D16, D27) | 2× (1A, 1C) | 4 | VYSOKÁ |
| `bicycle` | Bicycle Crunch | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | 3× (D13, D20, D30) | 1× (1B) | 4 | VYSOKÁ |
| `knee_pushup` | Kliky na kolenou | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D10, D17, D24) | 2× (3A, 3C) | 5 | VYSOKÁ |
| `legraises` | Zvedání nohou | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D9, D13, D27) | 1× (1A) | 4 | VYSOKÁ |
| `raise` | Upažování s činkami | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D3, D11, D24) | 3× (3A, 3B, 3C) | 6 | VYSOKÁ |
| `rollup` | Rolování do sedu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D4, D18, D25, D27) | 1× (1B) | 5 | VYSOKÁ |
| `sidekick` | Side Kick | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | 4× (D8, D15, D18, D29) | 1× (2B) | 5 | VYSOKÁ |
| `sideplank_reach` | Boční prkno s rotací | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | 2× (D6, D9) | 2× (1A, 1C) | 4 | VYSOKÁ |
| `triceps_kickback` | Triceps Kickback | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D3, D10, D17) | 2× (3A, 3C) | 5 | VYSOKÁ |
| `glute_bridge_march` | Pochod v mostu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D4, D8, D22) | 1× (2B) | 4 | STŘEDNÍ |
| `hamstring_walkouts` | Odkračování patami v mostu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D19, D22, D30) | 2× (2B, 2C) | 5 | STŘEDNÍ |
| `hundred` | Kmity pažemi vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D6, D11) | 1× (1A) | 3 | STŘEDNÍ |
| `revcrunch` | Obrácené zkracovačky | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D2, D6, D11) | 1× (1A) | 4 | STŘEDNÍ |
| `tabletop_crunch` | Tabletop Crunch | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D2, D13, D20, D23) | — | 4 | POZDĚJI PODLE NOVÝCH SESTAV |
| `double_crunch` | Dvojitá zkracovačka | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D4, D6, D16) | — | 3 | POZDĚJI PODLE NOVÝCH SESTAV |
| `single_leg_stretch` | Střídavé natahování nohou | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D9, D20, D23, D27) | — | 4 | POZDĚJI PODLE NOVÝCH SESTAV |
| `straight_leg_raise` | Zvedání natažené nohy vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D1, D8, D15, D22) | — | 4 | PRIORITA PODLE PŘIPRAVENÉHO PROGRAMU |
| `swimming` | Swimming | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D10, D18, D25) | 1× (3B) | 4 | STŘEDNÍ |
| `toetap` | Střídavé spouštění špičky | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D9, D13) | 1× (1B) | 3 | STŘEDNÍ |
| `abduction` | Roznožování v mostu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D5) | — | 1 | STŘEDNÍ |
| `hammer_curl` | Kladivový zdvih | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D10, D17, D29) | 2× (3B, 3C) | 5 | STŘEDNÍ |
| `hip_march` | Střídavé zvedání nohou vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D2) | — | 1 | STŘEDNÍ |
| `inner_thigh` | Zdvihy spodní nohy | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 5× (D1, D8, D12, D15, D26) | 1× (2B) | 6 | STŘEDNÍ |
| `kneeling_hip_extension` | Zdvih pánve do vysokého kleku | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D12, D26) | 2× (2A, 2B) | 4 | STŘEDNÍ |
| `scissors` | Nůžky | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D11) | 1× (1C) | 2 | STŘEDNÍ |
| `tap` | Dotyky ramen v prkně | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D20, D24) | 1× (3C) | 3 | STŘEDNÍ |
| `double_leg_stretch` | Dvojité protažení | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D20, D23, D27) | 1× (1B) | 4 | STŘEDNÍ |
| `half_kneeling_oblique_crunch` | Šikmé zkracovačky v kleče | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D13) | — | 1 | NÍZKÁ |
| `prone_bent_knee_hip_extension` | Zanožování vleže na břiše s pokrčeným kolenem | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D12, D26) | 1× (2C) | 3 | NÍZKÁ |
| `supine_leg_open_close` | Roznožování a snožování vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D15, D19, D22) | 1× (2B) | 4 | NÍZKÁ |
| `kneeling_side_plank_leg_lift` | Boční prkno na kolenou se zvedáním nohy | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | — | — | 0 | NÍZKÁ |
| `seated_knee_circles` | Kroužení koleny v sedu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | — | — | 0 | NÍZKÁ |
| `side_plank_knee_drive` | Boční prkno s přitažením kolena | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | — | — | 0 | NÍZKÁ |

### C. Statické cviky, kde MP4 není potřeba — 5

| ID | Zobrazovaný název | START | HERO | END | Guide | Step | Muscle | MP4 | 30denní program | Spešly | Použití celkem | Priorita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| `plank` | Prkno na předloktích | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D3, D18, D30) | 2× (1C, 3B) | 5 | NENÍ POTŘEBA |
| `hollow` | Hollow Hold | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D2, D13) | 1× (1C) | 3 | NENÍ POTŘEBA |
| `sideplank` | Boční prkno | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D2, D16, D20) | 1× (1B) | 4 | NENÍ POTŘEBA |
| `bear_hover` | Medvědí vzpor | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D6, D16, D25) | 1× (1C) | 4 | NENÍ POTŘEBA |
| `reverse_plank` | Obrácené prkno | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D27) | 1× (1C) | 2 | NENÍ POTŘEBA |

### D1. Protažení a mobilita — dynamické provedení bez MP4 — 3

| ID | Zobrazovaný název | START | HERO | END | Guide | Step | Muscle | MP4 | 30denní program | Spešly | Použití celkem | Priorita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| `catcow` | Cat-Cow | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | 1× (D18P) | — | 1 | NÍZKÁ |
| `thread` | Protažení s rotací v kleku | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D17P) | — | 1 | NÍZKÁ |
| `spine` | Protažení páteře v sedu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | — | — | 0 | NÍZKÁ |

### D2. Protažení a mobilita — statické provedení bez potřeby MP4 — 7

| ID | Zobrazovaný název | START | HERO | END | Guide | Step | Muscle | MP4 | 30denní program | Spešly | Použití celkem | Priorita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| `figure_four` | Protažení hýždí vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 5× (D1P, D8P, D15P, D19P, D26P) | 3× (2AP, 2BP, 2CP) | 8 | NENÍ POTŘEBA |
| `sphinx` | Sfinga | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 5× (D6P, D9P, D13P, D16P, D23P) | 3× (1AP, 1BP, 1CP) | 8 | NENÍ POTŘEBA |
| `chest_opener` | Otevření hrudníku | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 3× (D3P, D10P, D24P) | 3× (3AP, 3BP, 3CP) | 6 | NENÍ POTŘEBA |
| `hamstring_supine` | Jemné protažení zadní strany stehna | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D5P, D12P, D22P, D29P) | — | 4 | NENÍ POTŘEBA |
| `supine_twist` | Rotace páteře vleže | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 4× (D2P, D11P, D27P, D30P) | — | 4 | NENÍ POTŘEBA |
| `mermaid` | Boční protažení v sedu | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 2× (D4P, D20P) | — | 2 | NENÍ POTŘEBA |
| `childs_pose` | Pozice dítěte | ✓ | ✓ | ✓ reuse | ✓ | ✓ | ✓ | — | 1× (D25P) | — | 1 | NENÍ POTŘEBA |

## Stav animací a doporučené pořadí

- Hotové animace: **18**
- ACTIVE cviky bez MP4 celkem: **49**
- Skutečně chybějící potřebné animace: **37** (dynamické cviky B + dynamická mobilita D1)
- Bez potřeby MP4: **12** (statické cviky C + statická protažení D2)

### Fyzické MP4 versus runtime

V `Pilates Assets/02_Exercise_Cards/` bylo 2026-12-15 fyzicky nalezeno **85
MP4** v 17 cvikových složkách. Pouze 17 z nich je hotových ve smyslu runtime
mapování. Zbývajících **68 MP4 je nenapojených**; jde o pracovní generace,
reference, střihy nebo kandidáty a bez individuálního approval se nesmějí
označit za hotové ani automaticky smazat.

Nenapojené MP4 podle složky: Chest Fly 9, Chest Press 3, Clamshell 3, Dead Bug
10, Donkey Kick 9, Fire Hydrant 5, Frog Pumps 4, Glute Bridge 1, Heel Taps 5,
Side Leg Lift 4 a Standing Side Bend 15. Ostatní cvikové složky s MP4 obsahují
jen aktuálně namapovaný finální soubor.

Další prioritní cvik pro animaci je `russian` (Rotace trupu v sedu). Samotné datum nebo
název `final`, `preview` či `candidate`
není approval; rozhoduje explicitní schválení a runtime mapping.

Priorita vychází z charakteru pohybu a počtu zařazení: vysoká = 5+ použití, střední = 2–4, nízká = 0–1. U shodné priority je pořadí podle četnosti.

### VYSOKÁ

1. `russian` — Rotace trupu v sedu (30 dní 4×, Spešly 2×, celkem 6×)
2. `standing_oblique` — Boční zkracovačky ve stoji (30 dní 4×, Spešly 2×, celkem 6×)
3. `bicycle` — Bicycle Crunch (30 dní 4×, Spešly 1×, celkem 5×)
4. `knee_pushup` — Kliky na kolenou (30 dní 3×, Spešly 2×, celkem 5×)
5. `legraises` — Zvedání nohou (30 dní 4×, Spešly 1×, celkem 5×)
6. `plie` — Plié dřep (30 dní 3×, Spešly 2×, celkem 5×)
7. `raise` — Upažování s činkami (30 dní 2×, Spešly 3×, celkem 5×)
8. `rollup` — Rolování do sedu (30 dní 4×, Spešly 1×, celkem 5×)
9. `sidekick` — Side Kick (30 dní 4×, Spešly 1×, celkem 5×)
10. `sideplank_reach` — Boční prkno s rotací (30 dní 3×, Spešly 2×, celkem 5×)
11. `triceps_kickback` — Triceps Kickback (30 dní 3×, Spešly 2×, celkem 5×)

### STŘEDNÍ

1. `glute_bridge_march` — Pochod v mostu (30 dní 3×, Spešly 1×, celkem 4×)
2. `hamstring_walkouts` — Odkračování patami v mostu (30 dní 2×, Spešly 2×, celkem 4×)
3. `hundred` — Kmity pažemi vleže (30 dní 3×, Spešly 1×, celkem 4×)
4. `revcrunch` — Obrácené zkracovačky (30 dní 3×, Spešly 1×, celkem 4×)
5. `swimming` — Swimming (30 dní 3×, Spešly 1×, celkem 4×)
6. `toetap` — Střídavé spouštění špičky (30 dní 3×, Spešly 1×, celkem 4×)
7. `abduction` — Roznožování v mostu (30 dní 3×, Spešly 0×, celkem 3×)
8. `hammer_curl` — Kladivový zdvih (30 dní 1×, Spešly 2×, celkem 3×)
9. `hip_march` — Střídavé zvedání nohou vleže (30 dní 3×, Spešly 0×, celkem 3×)
10. `inner_thigh` — Zdvihy spodní nohy (30 dní 2×, Spešly 1×, celkem 3×)
11. `kneeling_hip_extension` — Zdvih pánve do vysokého kleku (30 dní 1×, Spešly 2×, celkem 3×)
12. `scissors` — Nůžky (30 dní 2×, Spešly 1×, celkem 3×)
13. `tap` — Dotyky ramen v prkně (30 dní 2×, Spešly 1×, celkem 3×)
14. `double_leg_stretch` — Dvojité protažení (30 dní 1×, Spešly 1×, celkem 2×)

### NÍZKÁ

1. `catcow` — Cat-Cow (30 dní 1×, Spešly 0×, celkem 1×)
2. `half_kneeling_oblique_crunch` — Šikmé zkracovačky v kleče (30 dní 1×, Spešly 0×, celkem 1×)
3. `prone_bent_knee_hip_extension` — Zanožování vleže na břiše s pokrčeným kolenem (30 dní 0×, Spešly 1×, celkem 1×)
4. `supine_leg_open_close` — Roznožování a snožování vleže (30 dní 0×, Spešly 1×, celkem 1×)
5. `thread` — Protažení s rotací v kleku (30 dní 1×, Spešly 0×, celkem 1×)
6. `kneeling_side_plank_leg_lift` — Boční prkno na kolenou se zvedáním nohy (30 dní 0×, Spešly 0×, celkem 0×)
7. `seated_knee_circles` — Kroužení koleny v sedu (30 dní 0×, Spešly 0×, celkem 0×)
8. `side_plank_knee_drive` — Boční prkno s přitažením kolena (30 dní 0×, Spešly 0×, celkem 0×)
9. `spine` — Protažení páteře v sedu (30 dní 0×, Spešly 0×, celkem 0×)

## Ověřené poznatky z animace `chest_fly`

- Použitý workflow: **Kling 2.6 Motion Control**, výstup **720p**, režim **Matches Image**.
- Při překrývání končetin ve START může být vhodnější použít HERO jako výchozí Character Image.
- Pohybová reference může vést sekvenci **HERO → START → HERO**; finální runtime střih se následně připraví jako **START → HERO → START**.
- Kritické biomechanické požadavky je nutné uvést už v prvním animačním promptu.

## Ověřené poznatky z animace `rainbow`

- Pro anatomicky složitý pohyb uspěl **Kling 4.0 — Omni Reference** s očíslovaným vícesnímkovým storyboardem a canonical START obrázkem.
- Prompt musí výslovně vyžadovat přesné pořadí snímků a jeden souvislý záběr bez koláže, čísel a textu.
- Generuje se pouze jeden směr pohybu; zpáteční pohyb se vytvoří následným obrácením schváleného videa.
- Chybné předchozí video se nepoužívá jako reference a před nasazením se vždy ověří měřítko proti CAMERA MASTERU.
- U Rainbow selhaly Motion Control, Keyframes, přímá Omni editace chybného videa i ruční spojování snímků. Vícesnímkový storyboard je proto preferovaná alternativa, když standardní workflow u složitého pohybu selhává.

## Nesrovnalosti opravené v dokumentaci

- Předchozí dokument uváděl 53 ACTIVE / 7 DRAFT / 1 INACTIVE; aktuální canonical lifecycle je 63 / 1 / 6.
- Všech 67 ACTIVE cviků má platné runtime mapování na fyzicky existující Muscle
  Card. To ale neznamená anatomické schválení: aktuální široké runtime kategorie
  neodpovídají u většiny původních 51 cviků přesným PRIMARY/SECONDARY profilům.
  Podrobný conformance audit je v `MUSCLE_CARD_PROFILE_AUDIT.md`.
- Starý OPEN úkol pro Guide/Step u `kneeling_hip_extension` je uzavřen; oba soubory existují a runtime je používá.
- Runtime obsahuje 16 platných MP4 mapování; všechna míří na fyzicky existující soubory a žádné nepatří neaktivnímu cviku.
- Všech sedm INACTIVE cviků včetně `banded_frog_pump` není součástí programu ani Spešlů.

## Metoda auditu

- ACTIVE = ID v `data.js` po odečtení explicitních DRAFT a INACTIVE z `exercise-lifecycle.js`.
- SOURCE/Guide/Step = runtime cesty z `referenceExerciseAssets` v `app.js` + fyzická existence po URL decode a odstranění cache query.
- Muscle Card = `exerciseMuscleCardAssignments` → `sharedMuscleCards` + fyzická existence PNG.
- MP4 = `workoutExerciseVideoSources` + fyzická existence videa.
- Použití = každý slot v 30denním programu a všech 9 Spešl sestavách; závěrečné protažení je započteno pro každou sestavu, ve které se spouští.
