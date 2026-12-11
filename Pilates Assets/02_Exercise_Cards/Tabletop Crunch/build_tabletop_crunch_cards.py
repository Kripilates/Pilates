# -*- coding: utf-8 -*-
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys


BASE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
TEMPLATE_PATH = BASE.parent / "Heel Taps" / "build_heel_taps_cards.py"
SPEC = spec_from_file_location("approved_card_builder", TEMPLATE_PATH)
builder = module_from_spec(SPEC)
SPEC.loader.exec_module(builder)

builder.START = BASE / "tabletop_crunch_start.png"
builder.HERO = BASE / "tabletop_crunch_hero.png"
builder.GUIDE = BASE / "tabletop_crunch_guide_card_v01.png"
builder.STEP = BASE / "tabletop_crunch_step_by_step_v01.png"
builder.EXPECTED_HASHES = {
    builder.START: "6b8ea1ce115b17c05f07b748f72ab6b32955d59a80be13d33fed0391710704fd",
    builder.HERO: "8569a23d14cffa9eeb4ece1819559f02a5468061a6a7ed47472725ac48c70cc3",
}
builder.TITLE = "TABLETOP CRUNCH"
builder.SUBTITLE = "Zkracovačky s nohama v tabletop"
builder.DESCRIPTION = "Posiluje přímý břišní sval při stabilních nohách a pánvi."
builder.PILLS = ("Břicho", "Bez pomůcky")
builder.GUIDE_HOW = [
    ("1", "Lehni si na záda. Zvedni nohy do tabletop, ruce lehce polož za hlavu a lokty nech otevřené."),
    ("2", "S výdechem zpevni břicho a zvedni hlavu, ramena a lopatky. Nohy drž bez pohybu."),
    ("3", "S nádechem se pomalu vrať do START. Pohyb opakuj bez švihu a tahání za hlavu."),
]
builder.GUIDE_WATCH = (
    "Netahej hlavu rukama, nezavírej lokty a nerozhoupávej trup. Nohy i pánev drž stabilní a nezvedej se švihem."
)
builder.GUIDE_MINI = [
    ("START", "Nohy v tabletop", builder.START),
    ("ZKRÁCENÍ", "Lopatky nad podložkou", builder.HERO),
    ("NÁVRAT", "Kontrolovaně dolů", builder.START),
]
builder.GUIDE_INFO = [
    ("breath", "DECH", "Výdech při zvednutí. Nádech při návratu."),
    ("focus", "ZAMĚŘ SE", "Nohy a pánev drž stabilní. Pohyb veď břichem."),
    ("repeat", "OPAKOVÁNÍ", "Zvednutí a spuštění trupu je jedno opakování."),
]
builder.STEP_TEXTS = [
    ("KROK 1", "VÝCHOZÍ POZICE", "Lehni si na záda, zvedni nohy do tabletop a ruce lehce polož za hlavu. Lokty nech otevřené.", builder.START),
    ("KROK 2", "KONTROLOVANÉ ZKRÁCENÍ", "S výdechem zvedni hlavu, ramena a lopatky. Nohy i pánev drž bez pohybu.", builder.HERO),
    ("KROK 3", "POMALÝ NÁVRAT", "S nádechem spusť trup zpět bez švihu a tahání za hlavu. Vrať se do START.", builder.START),
]
builder.STEP_BREATH = "Vydechuj při zvednutí trupu. Nadechuj se při kontrolovaném návratu."
builder.STEP_WATCH = builder.GUIDE_WATCH
builder.STEP_SUBTITLE = "TABLETOP CRUNCH / Zkracovačky s nohama v tabletop"


if __name__ == "__main__":
    builder.main()
