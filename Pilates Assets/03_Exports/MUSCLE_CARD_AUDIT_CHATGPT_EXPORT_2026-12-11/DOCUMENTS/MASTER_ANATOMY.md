# MOOVKA – MUSCLE CARD MASTER

## AUTORITATIVNÍ PROFILY CVIKŮ

Jediným zdrojem pravdy pro PRIMARY/SECONDARY profily aktivních cviků je `MUSCLE_CARD_PROFILE_AUDIT.md`.

Tento dokument definuje systém, taxonomii, tvorbu a evidenci schválených Muscle Cards. `app.js`, legacy Muscle Cards ani historické pracovní návrhy nejsou anatomickou autoritou.

## STATUS
Nový Muscle Card systém od 2026-09-11.

Starší Muscle Cards jsou pouze pracovní/reference materiál.
Pro nové a revidované Muscle Cards platí výhradně tento dokument.

---

# 1. LOCKED MASTER BODY

Základ všech Muscle Cards:

MOOVKA_MASTER_BODY_v02

MASTER BODY je ZAMČENÝ.

Při tvorbě Muscle Cards se NESMÍ změnit:
- tělesné proporce
- svalnatost
- silueta
- obličej
- vlasy
- oblečení
- poloha postavy
- FRONT/BACK
- měřítko
- kompozice
- grayscale kresba
- bílé pozadí

Muscle Card vzniká EDITACÍ tohoto MASTERU.
Postava se nikdy znovu negeneruje.

MASTER BODY představuje štíhlou, přirozeně ženskou,
zpevněnou postavu bez kulturistické svalnatosti.

---

# 2. OBSAH FINÁLNÍ MUSCLE CARD

Finální Muscle Card obsahuje POUZE:

- MOOVKA_MASTER_BODY_v02
- barevně označené relevantní svalové oblasti
- čisté bílé pozadí

Uvnitř PNG NESMÍ být:
- logo
- název cviku
- název svalů
- A01–A16
- legenda
- text
- ikony
- rámečky
- jiné grafické prvky

Význam karty je evidován v názvu souboru a v tomto dokumentu.

---

# 3. BARVY

## PRIMARY
Hlavní zapojené svaly.

Moovka Pink:
HEX #F05A78
RGB 240 / 90 / 120

Tato barva pochází přímo z finálního loga Moovka.

## SECONDARY
Významně zapojené pomocné nebo stabilizační svaly.

Používá STEJNÝ odstín #F05A78, pouze ve světlejší intenzitě.

Přesná intenzita SECONDARY bude zamčena po vizuálním testu
první kombinované Muscle Card.

Zakázáno:
- měnit odstín růžové mezi kartami
- používat korálovou
- používat jinou růžovou
- generovat PRIMARY a SECONDARY jako dva různé barevné odstíny

Rozdíl PRIMARY / SECONDARY vzniká pouze intenzitou stejné barvy.

---

# 4. ANATOMICKÉ OBLASTI

A01 – Core / přímé břišní
      rectus abdominis + vizuální oblast předního core
      FRONT

A02 – Šikmé břišní
      obliques
      FRONT + boční přesah

A03 – Flexory kyčle
      hip flexors / přední oblast kyčle a třísla
      FRONT

A04 – Hrudník
      pectoralis major
      FRONT

A05 – Ramena
      deltoids
      FRONT + BACK

A06 – Biceps
      biceps brachii
      FRONT

A07 – Triceps
      triceps brachii
      BACK

A08 – Lopatková oblast
      rhomboids / střední oblast mezi lopatkami
      BACK

A09 – Široký sval zad
      latissimus dorsi
      BACK

A10 – Vzpřimovače páteře
      erector spinae
      BACK

A11 – Hýždě
      gluteus maximus
      BACK

A12 – Boční hýždě
      gluteus medius/minimus / hip abductors
      BACK + boční přesah

A13 – Kvadricepsy
      přední strana stehen
      FRONT

A14 – Hamstringy
      zadní strana stehen
      BACK

A15 – Adduktory
      vnitřní strana stehen
      FRONT

A16 – Lýtka
      gastrocnemius / soleus oblast
      BACK

---

# 5. MASTER MASKS

Pro každou oblast vznikne jedna anatomicky schválená MASTER MASK:

A01_CORE
A02_OBLIQUES
A03_HIP_FLEXORS
A04_CHEST
A05_DELTOIDS
A06_BICEPS
A07_TRICEPS
A08_SCAPULAR
A09_LATS
A10_ERECTOR_SPINAE
A11_GLUTE_MAX
A12_LATERAL_GLUTES
A13_QUADRICEPS
A14_HAMSTRINGS
A15_ADDUCTORS
A16_CALVES

Po schválení MASTER MASK se její anatomické hranice ZAMKNOU.

Stejný sval se pro další kartu znovu nekreslí.

---

# 6. POJMENOVÁNÍ MUSCLE CARDS

Muscle Cards se NEJMENUJÍ podle cviku.

Název popisuje anatomický obsah karty.

Formát:

[PRIMARY]_primary_[SECONDARY]_secondary_muscles_v01.png

Příklady:

glutes_primary_hamstrings_core_secondary_muscles_v01.png

lateral_glutes_primary_core_secondary_muscles_v01.png

obliques_primary_core_secondary_muscles_v01.png

chest_primary_triceps_shoulders_secondary_muscles_v01.png

shoulders_primary_triceps_secondary_muscles_v01.png

Pokud karta nemá SECONDARY:

deltoids_primary_muscles_v01.png

Jeden PNG může používat více cviků se stejným anatomickým
PRIMARY/SECONDARY profilem.

Nevytvářet duplicitní PNG pro jednotlivé cviky.

---

# 7. EVIDENCE KARET

Každá vytvořená kombinace musí být zapsána před nasazením.

| FILE | PRIMARY | SECONDARY | CVIKY | STATUS |
|---|---|---|---|---|
| back_arms_primary_muscles_v01.png | Neověřeno | Neověřeno | runtime broad category | FYZICKY PŘÍTOMNÉ — ANATOMY APPROVAL OPEN |
| back_primary_muscles_v01.png | Záda | — | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| chest_back_primary_muscles_v01.png | Hrudník + záda | — | runtime broad category | FYZICKY PŘÍTOMNÉ — ANATOMY APPROVAL OPEN |
| chest_shoulders_arms_primary_muscles_v01.png | Neověřeno | Neověřeno | — | FYZICKY PŘÍTOMNÉ — APPROVAL/MAPPING OPEN |
| core_back_primary_muscles_v01.png | Neověřeno | Neověřeno | — | FYZICKY PŘÍTOMNÉ — APPROVAL/MAPPING OPEN |
| core_obliques_primary_muscles_v01.png | Core + šikmé břišní svaly | — | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| core_primary_muscles_v01.png | Core | — | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| core_primary_shoulders_secondary_muscles_v01.png | Core | Ramena | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| glutes_primary_core_secondary_muscles_v01.png | Hýždě | Core | přesný profil pro `frog`, aktuálně chybně nepřiřazen | SCHVÁLENO — RUNTIME MAPPING K OPRAVĚ |
| glutes_primary_muscles_v01.png | Hýždě | — | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| glutes_thighs_primary_muscles_v01.png | Neověřeno | Neověřeno | runtime broad category | FYZICKY PŘÍTOMNÉ — ANATOMY APPROVAL OPEN |
| shoulders_arms_primary_muscles_v01.png | Neověřeno | Neověřeno | runtime broad category | FYZICKY PŘÍTOMNÉ — ANATOMY APPROVAL OPEN |
| thighs_primary_muscles_v01.png | Stehna | — | — | NOVÁ JEDNOTNÁ SÉRIE — MAPOVÁNÍ OPEN |
| ChatGPT Image 17. 9. 2026 10_00_16.png | Neověřeno | Neověřeno | — | NESCHVÁLENO / NEMAPOVAT / PŘEJMENOVÁNÍ OPEN |
### ZAMÍTNUTO / ODSTRANĚNO

Tyto tři starší varianty nepatří do definitivně schválené jednotné vizuální série,
nejsou mapované v runtime a byly fyzicky odstraněny, aby nemohly být znovu použity:

- `chest_primary_shoulders_triceps_secondary_muscles_v01.png`
- `chest_primary_shoulders_triceps_secondary_muscles_v01(2).png`
- `plie_lower_body_primary_core_secondary_muscles_v01.png`

### Aktuální runtime použití (ověřeno 2026-12-11)

- Fyzicky existujících verzovaných Muscle Card PNG v repozitáři: **14**.
- Runtime používá: **13 unikátních PNG**.
- Aktivních cviků s fyzicky platnou runtime cestou: **63/63**.
- Broken runtime reference: **0**.
- Nepoužitý a bez doloženého approval: **1 PNG**
  (`ChatGPT Image 17. 9. 2026 10_00_16.png`).
- Anatomicky přesná shoda proti 51 autoritativním profilům: **2/51**;
  `frog` má přesnou schválenou kartu dostupnou, ale runtime používá jinou.
- Novějších ACTIVE cviků bez autoritativního PRIMARY/SECONDARY profilu: **12**.

Kompletní rozpis, 34 chybějících unikátních kombinací a samostatný plánovaný
profil `tabletop_crunch` jsou v `MUSCLE_CARD_PROFILE_AUDIT.md`. Technická
dostupnost PNG se nesmí vydávat za anatomické schválení.


Muscle Card PNG jsou uloženy v `Pilates Assets/02_Exercise_Cards/_Muscle_Cards/`.
Necommitnuté pracovní kandidáty v této složce nelze považovat za schválenou
knihovnu a do uvedeného počtu se nezapočítávají. Zdrojovými referencemi systému
jsou zamčené `00_CHATGPT_START/MASTER/02_REFERENCES/ANATOMY/MOOVKA_MASTER_BODY_v02.png`
a `00_CHATGPT_START/MASTER/02_REFERENCES/ANATOMY/MASTER_BODY_MAP_v02.png`.

STATUS:
ČEKÁ
VYTVOŘENO
SCHVÁLENO

SCHVÁLENO = anatomie, MASTER BODY i barevnost jsou zamčené.

---

# 8. PRAVIDLO PRO CVIKY

Muscle Card neukazuje všechny svaly, které se při pohybu
technicky nějak zapojují.

Zobrazuje:

PRIMARY
= hlavní svaly / hlavní cílová oblast cviku

SECONDARY
= významné pomocné nebo stabilizační svaly, jejichž zapojení
je užitečné uživatelce znát

Nezvýrazňovat nevýznamné pomocné svaly.

Účelem karty je pomoci uživatelce pochopit:
- kde má cvik primárně pracovat
- které další oblasti mohou významně pracovat
- zda pocit v sekundární oblasti může být normální

U mobility/stretch cviků označuje zvýraznění oblast,
která se primárně nebo sekundárně protahuje/mobilizuje.

---

# 9. WORKFLOW

1. MOOVKA_MASTER_BODY_v02 – SCHVÁLENO / LOCKED
2. MASTER BODY MAP A01–A16
3. vytvořit MASTER MASK jednotlivých oblastí
4. QA každé masky
5. schválenou masku zamknout
6. sestavit anatomický profil všech 51 cviků
7. najít identické profily
8. vytvořit pouze unikátní Muscle Cards
9. QA PRIMARY / SECONDARY / MASTER BODY
10. zapsat kartu do evidence
11. až potom předat hotová PNG + mapování Codexu

Po každé nově vytvořené nebo upravené Muscle Card se QA provádí automaticky,
bez čekání na žádost uživatele. Kontroluje přesný PRIMARY/SECONDARY profil,
anatomické hranice, MASTER BODY identitu, proporce, svalnatost, FRONT/BACK,
kompozici, růžovou barvu, čisté pozadí, rozměry a absenci artefaktů.

Výsledek je `PASS / SCHVÁLENO` nebo `FAIL / NESCHVÁLENO`. FAIL se nesmí předat
Codexu k runtime mapování. Menší generativní odchylka je přípustná pouze tehdy,
není-li při běžném pohledu patrná a nemění identitu, proporce, svalnatost,
kompozici ani anatomii.

## Jeden nebo dva pohledy

- Použij jeden pohled, pokud sám úplně a přesně vysvětluje daný profil.
- Použij FRONT + BACK, pokud jsou pro správné vysvětlení potřeba oba.
- Karta se neupravuje jen proto, aby měla stejný počet postav jako jiná karta.
- Aplikační wrapper musí zachovat poměr stran, `object-fit: contain`, bez ořezu
  a bez natažení; layout detailu se kvůli počtu pohledů nemění.

Codex anatomii nevymýšlí a Muscle Cards nekreslí.
Codex pouze zapojí již SCHVÁLENÉ PNG podle tohoto dokumentu.

---

# 10. LAYOUT APLIKACE

ANATOMICKÝ OBSAH SE MĚNÍ, LAYOUT NE.

Současný DOM, rozměry, CSS a pořadí detailu jsou zamčené.

Nové Muscle Cards se musí přizpůsobit existujícímu
rozložení aplikace, nikoli rozložení novým kartám.

Neměnit:
- detail renderer
- HTML strukturu detailu
- CSS layout
- rozměry Muscle Card sekce
- Guide Card
- Step by Step
- workout logiku

Commit: NE
Push: NE
