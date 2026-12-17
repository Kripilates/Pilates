# MOOVKA — PROJECT GUIDE A HANDOFF PRO NOVÉ VLÁKNO

Status: **ACTIVE PROJECT CONTEXT**
Aktualizováno: **2026-12-15**

Tento dokument je kompaktní předání projektu do nového ChatGPT vlákna. Není
paralelní autoritou pro specializované oblasti. Vizuální konstanty určuje
`MASTER_REFERENCE.md`, image proces `IMAGE_WORKFLOW.md`, kontrolu jednoho
obrázku `MASTER_IMAGE_CHECKLIST.md` a ověřený runtime/asset stav
`EXERCISE_PROGRESS.md`.

## 1. Co je Moovka

Moovka je mobilní domácí cvičební aplikace se společným rendererem cviků,
30denním programem, devíti Spešl tréninky a knihovnou cviků. Prioritou je
bezpečná technika, dlouhodobá použitelnost, přirozené ovládání, vizuální
konzistence a pestrý kruhový formát.

Pořadí projektových priorit:

1. správná technika a bezpečnost;
2. tréninková účinnost a smysluplná pestrost;
3. stabilita aplikace a dat;
4. konzistentní vizuály a anatomie;
5. rychlost práce.

## 2. Ověřený stav repozitáře

Ověřeno proti `data.js`, `app.js`, `exercise-lifecycle.js`, fyzickým souborům a
lifecycle testům dne 2026-12-10.

- Branch: `main`.
- Ověřený HEAD při aktualizaci: `0b6319bea7f4d80dfa14fc0b12cbc8255ec816c2`.
- `APP_VERSION`: `v59.207-dev`.
- Lokální HTML používá `data.js?v=local-dev` a `app.js?v=local-dev`; Pages build
  vytváří deploymentové cache tokeny centrálně.
- Lifecycle: **67 ACTIVE / 0 DRAFT / 7 INACTIVE**.
- DRAFT: žádný.
- INACTIVE: `band_pull_apart`, `bridge_band`, `calf_raise`,
  `standing_hamstring_curl_band`, `straight_leg_ball_squeeze`, `swan`,
  `banded_frog_pump`.
- ACTIVE assety: START 67/67, HERO 67/67, END 67/67, Guide 67/67, Step 67/67,
  Muscle Card 67/67.
- Runtime MP4: **18/67**. Přesná tabulka a priority jsou v
  `EXERCISE_PROGRESS.md`.
- Items aktuálního 30denního programu odpovídají schválenému
  `moovka_30_program.json`; názvy dní, poznámky, závěrečná protažení a systém
  obtížností 2/3/3 zůstávají zachované.
- Fyzicky je ve složkách cviků více pracovních MP4 než runtime mapování. Samotná
  existence MP4 neznamená schválenou animaci; za hotovou se považuje pouze
  fyzicky existující soubor uvedený v `workoutExerciseVideoSources` v `app.js`.
- `tabletop_crunch` je ACTIVE a má schválené START/HERO, END reuse START,
  Guide, Step, knihovní náhled a Muscle Card A01 PRIMARY / A02 SECONDARY.

Lifecycle je dynamický. Žádný pevný expected count není technický invariant.
ACTIVE ID musí projít strict kontrolou asset mapy, SOURCE a camera/pose class;
DRAFT se nesmí dostat do programu ani do runtime knihovny.

### Aktivní adresářová struktura

- `00_CHATGPT_START/` — vstup pro nový chat a MASTER autority;
- `00_CODEX/` — technický stav, starší programové specifikace a Codex podklady;
- `Pilates Assets/00_Project_Standards/` — naming a projektové standardy;
- `Pilates Assets/02_Exercise_Cards/<Exercise>/` — canonical finální exercise
  assety;
- `Pilates Assets/03_Exports/` — kandidáti, revize, QA, reporty a pracovní
  exporty; nejsou automaticky runtime;
- `tools/` — lifecycle testy, Pages build a QA generátory;
- `05_Archive/` — historické a zamítnuté podklady bez aktivní autority;
- kořenové `data.js`, `app.js`, `style.css`, `index.html`,
  `exercise-lifecycle.js` — produkční runtime.

## 3. Aktuální programy a Spešly

### Produkční 30denní program

- 30 kalendářních dnů;
- 26 tréninkových dnů a 4 odpočinkové dny;
- obtížnosti Lehká / Střední / Náročná;
- počet kol 2 / 3 / 3;
- jeden závěrečný stretch na tréninkový den;
- jediný runtime zdroj pravdy: `data.js`.

Aktuální program se tímto handoffem **nemění**. Historické exporty v
`Pilates Assets/03_Exports/` mohou být zastaralé a nesmějí přepsat `data.js`.

### Produkční Spešly

- 3 kategorie: Břicho + pas, Nohy + hýždě, Horní část těla;
- každá má varianty A/B/C, celkem 9 sestav;
- každá sestava má 8 cviků a vlastní závěrečné protažení;
- Spešly zůstávají beze změny a budou přehodnoceny až samostatně později.

## 4. Schválené strategické rozhodnutí: dva programy

### Stávající 30denní program

Zachovat jeho charakter, pestrost a 2/3/3 kol. Provést pouze jednotlivě
schválené cílené změny skladby nebo dávkování. Neprovádět plošné vyřazování
cviků ani automaticky neimplementovat žádnou starší auditní variantu.

### Plánovaný nový 56denní program

- 8 týdnů;
- 48 tréninkových a 8 odpočinkových dnů;
- jen Střední a Náročná obtížnost;
- 3/3 kola;
- samostatná skladba, nikoli prodloužená kopie 30denního programu;
- lze zahájit bez předchozího dokončení 30denního programu;
- názvy programů, konkrétní skladba, dávky a UI výběru zatím nejsou schválené.

Oba programy mají být dostupné vedle sebe a jejich progres musí být technicky
oddělený. Implementace začne až po schválení obou skladeb a návrhu UI.

## 5. Společná pravidla budoucích programů

Zachovat:

- domácí kruhový formát a přibližně 20–30 minut;
- rytmus 6 tréninkových dnů + 1 odpočinkový den týdně;
- postupnou progresi opakování/výdrží, ale ne automatické navyšování jen podle
  čísla dne;
- plynulé pořadí STOJ → KLEK/VZPOR → SED → LEH a minimum zbytečných přesunů;
- závěrečné protažení, pestrost a šetrnost ke kolenům;
- hmotnost činek jako individuální volbu nezávislou na obtížnosti;
- volitelné činky nebo gumu jen tam, kde dávají biomechanicky smysl.

Nezavádět povinnou evidenci hmotnosti, pevné váhy podle obtížnosti, povinné RIR,
automatické řízení váhy, nucená dvě kola u „lehčích“ dnů ani komplikované
sledování výkonu.

Svalové priority: vnitřní stehna, přímý břišní sval, hýždě, přední a zadní
stehna, stabilita středu, záda a přiměřeně ramena/paže/hrudník. Izolované cviky
na šikmé břišní svaly pouze citlivě omezit, ne plošně odstranit.

## 6. Audit V1–V5: status a rozhodnutí

Audit vznikl proto, že při dlouhodobém pravidelném cvičení nebylo dosaženo
očekávaného viditelného zpevnění. Ukázal potřebu účinnějšího zatížení,
silnějšího zastoupení vnitřních a předních stehen a přímého břišního svalu,
omezení nadbytečných překryvů hýžďových a izolovaných oblique cviků a kontroly
dávkování a využití odporu.

Auditní „série“ nejsou důkazem skutečných hypertrofických sérií. Skutečný stimul
závisí na odporu, technice, rozsahu, tempu, výkonu a rezervě opakování.

**V5 je zamítnutý analytický návrh. Není cílový program a nesmí se
implementovat.** Byl příliš radikální, příliš opakoval prioritní cviky, omezoval
oblíbené cviky a pestrost a vyžadoval nepřiměřené technické změny. Dostupná
auditní provenance a rozhodnutí jsou uložené v
`05_Archive/Training_Program_Audit_V1_V5_2026-12-10.md`.

## 7. Tři schválené nové cviky

Tyto tři cviky jsou dokončené a ACTIVE. Spolu s následně dokončeným
`straight_leg_raise` má katalog **67 ACTIVE cviků**.

### `tabletop_crunch` — Tabletop Crunch

- leh na zádech, kyčle a kolena 90/90;
- ruce lehce podpírají týl, lokty otevřené;
- START: hlava a lopatky na podložce;
- HERO: kontrolovaná flexe trupu se zvednutými lopatkami;
- nohy zůstávají nehybné;
- varianta s pažemi vpřed byla zamítnuta jako příliš podobná Hundred;
- schválené START/HERO, Guide, Step a knihovní náhled jsou nasazené;
- END používá START;
- Muscle Card A01 PRIMARY / A02 SECONDARY, metadata, runtime a lifecycle jsou
  dokončené; cvik zatím není v programu ani ve Spešlech.

### `double_crunch` — Double Crunch

- současná kontrolovaná flexe horní části trupu a zadní náklon/zvednutí pánve;
- kombinuje horní zkracovačku s Reverse Crunch;
- schválené START/HERO, Guide a Step jsou nasazené; END používá START;
- používá schválenou existující kartu pro přímé a šikmé břišní svaly.

### `single_leg_stretch` — Single Leg Stretch

- střídavé natahování nohou s horní částí trupu nahoře;
- přímý břišní sval pracuje převážně izometricky;
- schválené START/HERO, Guide a Step jsou nasazené; END používá START;
- používá schválenou existující kartu pro core;
- nemá se vydávat za plnou náhradu dynamické flexe přímého břišního svalu.

Dávkování všech tří se stanoví až při schvalování programů.

## 8. Připravené canonical složky a názvy

- `Pilates Assets/02_Exercise_Cards/Tabletop Crunch/`
- `Pilates Assets/02_Exercise_Cards/Double Crunch/`
- `Pilates Assets/02_Exercise_Cards/Single Leg Stretch/`

Očekávané finální soubory:

- `<id>_start.png`
- `<id>_hero.png`
- `<id>_guide_card_v01.png`
- `<id>_step_by_step_v01.png`
- `<id>_loop_h264.mp4` — finální MP4 naming potvrdit před integrací

Samostatný END vzniká pouze tehdy, když se anatomicky liší od START. Kandidáti,
revize, storyboardy a pracovní videa patří do `Pilates Assets/03_Exports/`, ne
do canonical runtime složky.

## 9. Vizuální standard — povinné autority

Před každou tvorbou nebo opravou SOURCE načti jako aktivní reference:

- `00_CHATGPT_START/MASTER/02_REFERENCES/MODEL/MASTER_FACE.png`
- `00_CHATGPT_START/MASTER/02_REFERENCES/MODEL/MASTER_MODEL.png`
- `00_CHATGPT_START/MASTER/02_REFERENCES/ENVIRONMENT/MOOVKA_MASTER_ENVIRONMENT_v02.png`
- odpovídající camera class z `MASTER/02_REFERENCES/CAMERA/`;
- `00_CHATGPT_START/MASTER/02_REFERENCES/MAT/MASTER_MAT_183x68.jpg`;
- schválený paired SOURCE nebo výslovný EXERCISE_REFERENCE pro techniku pózy.

Používá se tatáž dospělá přirozeně atletická modelka: přirozený obličej a
pokožka, světle hnědé/dark-blonde vlasy s jemnými zlatavými/karamelovými prameny
v přirozeném culíku, korálový top v původním střihu s tenkými ramínky, tmavě antracitové
legíny a bosé nohy. Podložka má 183 × 68 cm a je fyzickou autoritou měřítka.

START/HERO/MID/END musí zachovat identitu, proporce, model↔mat scale, kameru,
perspektivu, studio, světlo, barvu, outfit a vybavení. Mění se pouze požadovaná
fáze. Kontrolují se anatomie, celé ruce/chodidla/vlasy, skvrny, deformace,
nepřirozené textury, stíny a náhodné objekty. Po každé tvorbě nebo editaci platí
`GENERATE/EDIT → VISIBLE QA → PASS/FAIL → STOP`.

Při opakovaném neúspěchu se špatný kandidát znovu nepoužívá jako reference;
práce se vrátí k aktuálním MASTERům a posledním schváleným podkladům. Kompletní
pravidla jsou v `MASTER_REFERENCE.md`, `IMAGE_WORKFLOW.md` a
`MASTER_IMAGE_CHECKLIST.md`.

## 10. Naming, ukládání a runtime integrace

- SOURCE: 1536 × 1024 RGB PNG, unversioned `<id>_start.png`,
  `<id>_hero.png`; MID/END jen pokud skutečně existují jako odlišná fáze.
- Guide: 780 × 1688 RGB PNG; Step: 780 × 2280 RGB PNG; vytváří Codex ze
  schválených SOURCE pomocí současných šablon.
- Canonical finální assety jsou přímo v
  `Pilates Assets/02_Exercise_Cards/<Exercise>/`.
- Pracovní exporty a QA patří do `Pilates Assets/03_Exports/`.
- Knihovní thumbnail používá aktuální HERO mapping; nesmí vznikat ručně
  udržovaná obsahově odlišná kopie.
- Runtime cvik vyžaduje metadata v `data.js`, lifecycle stav, blok
  `referenceExerciseAssets`, camera/pose class, START/HERO/END, Guide/Step,
  Muscle Card a fyzicky existující cesty se správným case.
- Video se považuje za nasazené pouze po mapování v
  `workoutExerciseVideoSources`; přehrávač zajišťuje autoplay/muted/loop/
  playsinline, HERO fallback a uvolnění při změně cviku.
- Pro Kling jsou připravené Elementy **Moovka Model** a **Moovka Studio**.
  U složitějších pohybů se kombinují oba Elementy, canonical START a pohybová
  reference. U jednoduchých pohybů se kvůli úspoře kreditů preferují
  **Keyframes**, pokud bezpečně zachovají identitu, prostředí a techniku cviku.
- WebP/Pages optimalizaci provádí build pipeline. SOURCE PNG se nenahrazuje
  ručně optimalizovanou kopií.

## 11. Rozdělení práce

### Uživatelka + ChatGPT

- koncepce cviků, programů a designu aplikace;
- tvorba a schválení START/HERO/případného END;
- tvorba a schvalování animací;
- vizuální, anatomické a obsahové QA.

### Codex

- příprava složek a uložení schválených podkladů;
- Guide/Step ze schválených SOURCE podle šablon;
- kontrola rozměrů, formátů, cest, WebP/build integrace a runtime;
- implementace schválených změn, cílené mappingy, testy a dokumentace;
- pracovat úsporně a neprovádět plošné audity bez výslovného zadání.

Guide a Step se znovu negenerují jako samostatný AI vizuál. Codex je skládá ze
schválených podkladů. Commit ani push se neprovádí bez výslovného pokynu.

## 12. Nejbližší plán práce

1. Zachovat původní 30denní program a provést v něm pouze jednotlivě a společně
   schválené výměny cviků.
2. Sestavit nový samostatný 56denní program.
3. Přizpůsobit aplikaci dvěma samostatným programům včetně odděleného progresu.
4. Zkontrolovat Spešly a upravit je pouze podle samostatně schválených změn.
5. Pokračovat ve zbývajících animacích podle skutečného využití cviků v nových
   sestavách.

Aktuální lifecycle **67 ACTIVE / 0 DRAFT / 7 INACTIVE** je dosažen.
Schválených runtime animací je nyní **17**; další pořadí se po
schválení nových sestav přepočítá podle jejich skutečného využití.

## 13. Minimální balík pro nové ChatGPT vlákno

### Povinné dokumenty

1. `00_CHATGPT_START/00_READ_FIRST.md`
2. `00_CHATGPT_START/MASTER/01_DOCUMENTS/CHATGPT_PROJECT_GUIDE.md`
3. `00_CHATGPT_START/MASTER/01_DOCUMENTS/MASTER_REFERENCE.md`
4. `00_CHATGPT_START/MASTER/01_DOCUMENTS/IMAGE_WORKFLOW.md`
5. `00_CHATGPT_START/MASTER/01_DOCUMENTS/MASTER_IMAGE_CHECKLIST.md`
6. `00_CHATGPT_START/MASTER/01_DOCUMENTS/EXERCISE_PROGRESS.md`

### Povinné vizuální reference

1. `00_CHATGPT_START/MASTER/02_REFERENCES/MODEL/MASTER_FACE.png`
2. `00_CHATGPT_START/MASTER/02_REFERENCES/MODEL/MASTER_MODEL.png`
3. `00_CHATGPT_START/MASTER/02_REFERENCES/ENVIRONMENT/MOOVKA_MASTER_ENVIRONMENT_v02.png`
4. `00_CHATGPT_START/MASTER/02_REFERENCES/MAT/MASTER_MAT_183x68.jpg`
5. `00_CHATGPT_START/MASTER/02_REFERENCES/CAMERA/MOOVKA_MASTER_CAMERA_LYING_SCALE_POSITION_v01_REFERENCE_ONLY.png`

Všechny tři plánované cviky jsou LYING; další camera reference přilož až tehdy,
když se řeší jiná camera class. Pro konkrétní nový obrázek přilož také poslední
schválený paired SOURCE nebo výslovnou pose reference.

### Volitelné technické podklady

- `data.js` — pouze když se posuzuje přesná aktuální skladba/dávkování;
- `app.js` a `exercise-lifecycle.js` — pouze při runtime integraci;
- `00_CODEX/00_CODEX_STATE.md` — při technickém pokračování Codexu;
- camera `.md` specifikace a environment SPEC podle konkrétního vizuálního úkolu.

### Archivní analytické podklady

- `05_Archive/Training_Program_Audit_V1_V5_2026-12-10.md`
- `00_CODEX/30_DAY_PROGRAM_AUDIT.md`
- `00_CODEX/30_DAY_3_LEVEL_DIFFICULTY_AUDIT.md`
- `00_CODEX/30_DAY_3_LEVEL_FINAL_SPEC.md`

Archiv nahrávej jen při práci na programové strategii. Nesmí být použit jako
runtime nebo implementační autorita proti `data.js` a tomuto schválenému
rozhodnutí.
