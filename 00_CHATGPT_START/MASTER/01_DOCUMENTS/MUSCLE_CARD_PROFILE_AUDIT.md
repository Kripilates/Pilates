# MOOVKA – MUSCLE CARD PROFILE AUDIT

Status: AUTHORITATIVE  
Datum: 2026-09-12
Aktivní cviky: 51

## Pravidla

- PRIMARY = hlavní cílová oblast.
- SECONDARY = významná pomocná/stabilizační oblast, kterou má smysl uživatelce zobrazit.
- Nezobrazovat každý technicky aktivní sval.
- U stretch/mobility znamená zvýraznění protahovanou/mobilizovanou oblast.
- Stejný PRIMARY + SECONDARY profil může používat jeden shared PNG.
- Odlišný profil nesmí být násilně sloučen jen kvůli reuse.
- `—` = bez SECONDARY.
- Tento soubor je jediný zdroj pravdy pro anatomický profil Muscle Cards.
- `app.js` ani legacy Muscle Cards nejsou anatomická autorita.

## Taxonomie

- A01 = Core / přímé břišní
- A02 = Šikmé břišní
- A03 = Flexory kyčle
- A04 = Hrudník
- A05 = Ramena
- A06 = Biceps
- A07 = Triceps
- A08 = Lopatková oblast
- A09 = Široký sval zad
- A10 = Vzpřimovače páteře
- A11 = Hýždě / gluteus maximus
- A12 = Boční hýždě / gluteus medius-minimus
- A13 = Kvadricepsy
- A14 = Hamstringy
- A15 = Adduktory
- A16 = Lýtka

## Finální audit

| ID | PRIMARY | SECONDARY |
|---|---|---|
| abduction | A11 + A12 | A01 |
| bicycle | A01 + A02 | A03 |
| bird | A01 | A10 + A11 |
| catcow | A10 | A04 |
| chest_fly | A04 | A05 |
| chest_opener | A04 | A05 |
| chest_press | A04 | A05 + A07 |
| childs_pose | A09 + A10 | A11 |
| clam | A12 | A01 |
| deadbug | A01 | A03 |
| donkey | A11 | A14 + A01 |
| dumbbell_pullover | A04 + A09 | A07 |
| figure_four | A11 + A12 | — |
| frog | A11 | A01 |
| glute_bridge_march | A11 | A14 + A01 |
| hamstring_supine | A14 | — |
| heeltaps | A02 | A01 |
| hip | A11 | A14 + A01 |
| hip_march | A01 | A03 |
| hollow | A01 | A03 |
| hundred | A01 | A02 + A03 |
| hydrant | A12 | A01 + A02 |
| inner_thigh | A15 | A01 |
| knee_pushup | A04 | A05 + A07 |
| legraises | A01 | A03 |
| mermaid | A02 + A09 | — |
| plank | A01 | A05 |
| plie | A11 + A13 + A15 | A01 |
| press | A05 | A07 |
| rainbow | A11 + A12 | A01 |
| raise | A05 | — |
| rdl | A11 + A14 | A10 + A15 |
| revcrunch | A01 | A02 |
| rollup | A01 | — |
| row | A08 + A09 | A05 + A06 |
| russian | A02 | A01 |
| scissors | A01 | A03 |
| sidekick | A12 | A11 + A03 + A02 |
| sideleg | A12 | A01 |
| sideplank | A02 | A05 + A12 |
| sideplank_reach | A02 | A05 + A12 |
| sphinx | A01 | A04 |
| spine | A10 + A14 | — |
| standing_oblique | A02 | — |
| standing_side_bend | A02 | — |
| supine_twist | A02 + A11 | A04 |
| swimming | A10 + A11 + A14 | A05 |
| tap | A01 + A02 | A05 |
| thread | A08 + A09 | A10 |
| toetap | A01 | A03 |
| triceps_kickback | A07 | — |

## Runtime poznámka

Při ověření dne 2026-09-12 obsahuje aktuální aktivní program přesně 51 ID z
této tabulky. `dumbbell_pullover` je aktivní a `swan` je historický/inaktivní.
Starší stavové záznamy, které uvádějí `swan` jako aktivní, nejsou proti této
tabulce autoritou.

Audit popisuje požadovaný anatomický profil, nikoli automaticky skutečné runtime
mapování. Například `frog` má přesně A11 PRIMARY + A01 SECONDARY, takže nesmí
sdílet kartu A11 PRIMARY + A14/A01 SECONDARY. Dokud neexistuje schválený přesný
PNG profil, vede se jeho Muscle Card jako `OPEN / MAPPING K OPRAVĚ`; runtime se
opravuje pouze v samostatném implementačním úkolu.

## Runtime conformance audit — 2026-12-11

Tato část nemění historické profily výše. Zachycuje aktuální stav katalogu a
odděluje dvě různé kontroly:

- **technická dostupnost:** runtime cesta vede na existující PNG,
- **anatomická shoda:** PRIMARY/SECONDARY přesně odpovídají tomuto dokumentu.

### Technická inventura

- ACTIVE cviky: **64**
- ACTIVE přiřazení v `exerciseMuscleCardAssignments`: **64/64**
- neexistující runtime cesty: **0**
- fyzické PNG v `_Muscle_Cards`: **14**
- PNG použitá runtime: **14**
- fyzicky přítomné, ale nepoužité a bez canonical názvu/approval:
  `ChatGPT Image 17. 9. 2026 10_00_16.png`
- binárně identické duplicity: **0**

Nepoužité `ChatGPT Image 17. 9. 2026 10_00_16.png` neodpovídá zamčenému
pojmenování ani evidenci schválených karet. Audit jej proto klasifikuje jako
**NESCHVÁLENO / NEMAPOVAT**, nikoli jako kartu připravenou k nasazení.

### Anatomická shoda proti 52 autoritativním profilům

- Přesná aktuální shoda: **3/52** — `rollup` (A01 / —), `plank` (A01 / A05)
  a `tabletop_crunch` (A01 / A02).
- Přesná schválená karta existuje, ale runtime používá jinou: **1/52** —
  `frog` má používat `glutes_primary_core_secondary_muscles_v01.png`, nikoli
  `glutes_thighs_primary_muscles_v01.png`.
- Neúplné, příliš široké nebo významově odlišné přiřazení: **48/52**.
- ACTIVE cviky bez autoritativního profilu v této tabulce: **12** —
  `bear_hover`, `double_leg_stretch`, `half_kneeling_oblique_crunch`,
  `hammer_curl`, `hamstring_walkouts`, `kneeling_hip_extension`,
  `kneeling_side_plank_leg_lift`, `prone_bent_knee_hip_extension`,
  `reverse_plank`, `seated_knee_circles`, `side_plank_knee_drive`,
  `supine_leg_open_close`.

U těchto 12 cviků nelze PRIMARY/SECONDARY bezpečně doplnit z názvu runtime
kategorie. Je nutné nejprve schválit jejich profil v této autoritativní tabulce.

### Aktuální runtime karty a přiřazené cviky

Všechny níže uvedené cesty fyzicky existují. Stav „MISMATCH“ znamená rozpor s
profilem výše, nikoli broken image.

| Runtime karta | Cviky | Anatomický stav |
|---|---|---|
| `back_primary_muscles_v01.png` | `catcow`, `childs_pose`, `sphinx`, `spine`, `thread` | 5× MISMATCH |
| `back_arms_primary_muscles_v01.png` | `row`, `swimming` | 2× MISMATCH |
| `chest_back_primary_muscles_v01.png` | `dumbbell_pullover` | MISMATCH — chybí A07 SECONDARY |
| `chest_shoulders_arms_primary_muscles_v01.png` | `chest_fly`, `chest_opener`, `chest_press`, `knee_pushup` | 4× příliš široké / bez PRIMARY-SECONDARY intenzity |
| `core_primary_muscles_v01.png` | `deadbug`, `double_leg_stretch`, `hollow`, `hundred`, `legraises`, `revcrunch`, `rollup`, `scissors`, `seated_knee_circles`, `toetap` | `rollup` EXACT; 7× MISMATCH; 2× PROFILE OPEN |
| `core_back_primary_muscles_v01.png` | `bird` | MISMATCH — chybí A11 a role A10 není SECONDARY |
| `core_obliques_primary_muscles_v01.png` | `bicycle`, `heeltaps`, `half_kneeling_oblique_crunch`, `mermaid`, `russian`, `side_plank_knee_drive`, `standing_oblique`, `standing_side_bend`, `supine_twist` | 7× MISMATCH; 2× PROFILE OPEN |
| `core_primary_shoulders_secondary_muscles_v01.png` | `bear_hover`, `kneeling_side_plank_leg_lift`, `plank`, `reverse_plank`, `sideplank`, `sideplank_reach` | `plank` EXACT; 2× MISMATCH; 3× PROFILE OPEN |
| `glutes_primary_muscles_v01.png` | `clam`, `donkey`, `hip`, `hydrant`, `kneeling_hip_extension`, `prone_bent_knee_hip_extension`, `rainbow`, `sideleg` | 6× MISMATCH; 2× PROFILE OPEN |
| `glutes_primary_core_secondary_muscles_v01.png` | `glute_bridge_march`, `hip_march` | 2× MISMATCH; přesná karta pro `frog` je zde dostupná |
| `glutes_thighs_primary_muscles_v01.png` | `abduction`, `figure_four`, `frog`, `hamstring_walkouts`, `plie`, `rdl`, `sidekick`, `tap` | 6× MISMATCH; `frog` má přesnou kartu dostupnou jinde; 1× PROFILE OPEN |
| `shoulders_arms_primary_muscles_v01.png` | `hammer_curl`, `press`, `raise`, `triceps_kickback` | 3× MISMATCH; 1× PROFILE OPEN |
| `thighs_primary_muscles_v01.png` | `hamstring_supine`, `inner_thigh`, `supine_leg_open_close` | 2× MISMATCH; 1× PROFILE OPEN |

### Povinně prověřené dříve otevřené cviky

| ID | Autoritativní profil | Aktuální runtime | Výsledek |
|---|---|---|---|
| `clam` | A12 PRIMARY / A01 SECONDARY | `glutes_primary_muscles_v01.png` (A11) | NESPRÁVNĚ |
| `hamstring_supine` | A14 PRIMARY / — | `thighs_primary_muscles_v01.png` | PŘÍLIŠ ŠIROKÉ |
| `sidekick` | A12 PRIMARY / A11+A03+A02 SECONDARY | `glutes_thighs_primary_muscles_v01.png` | NESPRÁVNĚ / NEÚPLNÉ |
| `sideleg` | A12 PRIMARY / A01 SECONDARY | `glutes_primary_muscles_v01.png` (A11) | NESPRÁVNĚ |
| `thread` | A08+A09 PRIMARY / A10 SECONDARY | `back_primary_muscles_v01.png` | PŘÍLIŠ ŠIROKÉ / BEZ INTENZIT |

`clam` a `sideleg` mohou sdílet jedinou novou kartu
`lateral_glutes_primary_core_secondary_muscles_v01.png`.

Pro `sidekick` je potřeba nová, vizuálně sjednocená a anatomicky opravená karta
A12 PRIMARY / A11+A03+A02 SECONDARY. Dříve odstraněná stejnojmenná varianta se
nesmí obnovit, protože byla zamítnuta kvůli nevhodnému přesahu do třísla.

### Unikátní profily, které chybí

Existuje 37 unikátních autoritativních profilů. Přesné PNG už pokrývá A01/—,
A01/A02, A01/A05 a A11/A01. Zbývá **33 unikátních kombinací**:

| PRIMARY | SECONDARY | Cviky |
|---|---|---|
| A01+A02 | A03 | `bicycle` |
| A01+A02 | A05 | `tap` |
| A01 | A02+A03 | `hundred` |
| A01 | A03 | `deadbug`, `hip_march`, `hollow`, `legraises`, `scissors`, `toetap` |
| A01 | A04 | `sphinx` |
| A01 | A10+A11 | `bird` |
| A02+A09 | — | `mermaid` |
| A02+A11 | A04 | `supine_twist` |
| A02 | — | `standing_oblique`, `standing_side_bend` |
| A02 | A01 | `heeltaps`, `russian` |
| A02 | A05+A12 | `sideplank`, `sideplank_reach` |
| A04+A09 | A07 | `dumbbell_pullover` |
| A04 | A05 | `chest_fly`, `chest_opener` |
| A04 | A05+A07 | `chest_press`, `knee_pushup` |
| A05 | — | `raise` |
| A05 | A07 | `press` |
| A07 | — | `triceps_kickback` |
| A08+A09 | A05+A06 | `row` |
| A08+A09 | A10 | `thread` |
| A09+A10 | A11 | `childs_pose` |
| A10+A11+A14 | A05 | `swimming` |
| A10+A14 | — | `spine` |
| A10 | A04 | `catcow` |
| A11+A12 | — | `figure_four` |
| A11+A12 | A01 | `abduction`, `rainbow` |
| A11+A13+A15 | A01 | `plie` |
| A11+A14 | A10+A15 | `rdl` |
| A11 | A14+A01 | `donkey`, `glute_bridge_march`, `hip` |
| A12 | A01 | `clam`, `sideleg` |
| A12 | A01+A02 | `hydrant` |
| A12 | A11+A03+A02 | `sidekick` |
| A14 | — | `hamstring_supine` |
| A15 | A01 | `inner_thigh` |

Tento seznam nezahrnuje 12 novějších ACTIVE cviků, dokud pro ně nebude
schválen autoritativní profil.

### Tabletop Crunch — schválený profil a karta

`tabletop_crunch` je ACTIVE a runtime používá schválenou kartu
`core_primary_obliques_secondary_muscles_v01.png`.

- PRIMARY: **A01 Core / přímý břišní sval**
- SECONDARY: **A02 šikmé břišní svaly**
- hluboká stabilizace středu je funkčně součástí A01; nevytváří se nová A-kóta
- přesná existující schválená karta: **ANO**
- `core_primary_muscles_v01.png` postrádá A02 SECONDARY
- `core_obliques_primary_muscles_v01.png` zobrazuje A01+A02 bez rozlišení
  PRIMARY/SECONDARY a není přesnou náhradou

Schválený soubor:
`core_primary_obliques_secondary_muscles_v01.png`

Zamčené parametry karty:

1. Editovat výhradně zamčený `MOOVKA_MASTER_BODY_v02`; postavu negenerovat
   znovu.
2. Zachovat přesně modelku, proporce, FRONT/BACK, měřítko, grayscale tělo,
   černé sportovní prádlo, bílé pozadí a kompozici.
3. PRIMARY: maska A01, plná Moovka pink `#F05A78`.
4. SECONDARY: maska A02, stejný odstín `#F05A78` ve schválené světlejší
   intenzitě.
5. Nezvýraznit A03 flexory kyčle, třísla, záda, ramena, hýždě ani stehna.
6. Žádný text, logo, legenda, rámeček ani ikona v PNG.
7. Výstup 1536×1024, RGB PNG, přesný název výše.
8. QA: žádný přesah pod anatomickou hranici core do třísla; A01 a A02 mají
   zřetelně odlišnou intenzitu, ale stejný růžový odstín.
