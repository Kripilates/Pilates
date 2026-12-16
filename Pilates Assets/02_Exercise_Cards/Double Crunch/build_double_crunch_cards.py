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

builder.START = BASE / "double_crunch_start.png"
builder.HERO = BASE / "double_crunch_hero.png"
builder.GUIDE = BASE / "double_crunch_guide_card_v01.png"
builder.STEP = BASE / "double_crunch_step_by_step_v01.png"
builder.EXPECTED_HASHES = {
    builder.START: "6b8ea1ce115b17c05f07b748f72ab6b32955d59a80be13d33fed0391710704fd",
    builder.HERO: "ac300df9edfc02cc95127ff0e76aa0fb8a483d248e5f6e448b678d7caaf230df",
}
builder.TITLE = "DVOJITÁ ZKRACOVAČKA"
builder.SUBTITLE = "Současné zkrácení trupu a přitažení kolen"
builder.DESCRIPTION = "Posiluje přímý břišní sval kontrolovaným pohybem trupu a pánve."
builder.PILLS = ("Břicho", "Bez pomůcky")
builder.GUIDE_HOW = [
    ("1", "Lehni si na záda, zvedni nohy do tabletop a ruce lehce polož za hlavu. Lokty nech otevřené."),
    ("2", "S výdechem současně zvedni lopatky, přitáhni kolena k hrudníku a pánev mírně nadzvedni."),
    ("3", "S nádechem se pomalu vrať do START. Pohyb veď břichem bez švihu a tahání za hlavu."),
]
builder.GUIDE_WATCH = (
    "Netahej hlavu rukama, nezavírej lokty a nerozhoupávej nohy. Pánev zvedej jen malým kontrolovaným pohybem."
)
builder.GUIDE_MINI = [
    ("START", "Nohy v tabletop", builder.START),
    ("DVOJITÉ ZKRÁCENÍ", "Lopatky a pánev vzhůru", builder.HERO),
    ("NÁVRAT", "Kontrolovaně do START", builder.START),
]
builder.GUIDE_INFO = [
    ("breath", "DECH", "Výdech při zkrácení. Nádech při návratu."),
    ("focus", "ZAMĚŘ SE", "Trup i pánev veď současně aktivací břicha."),
    ("repeat", "OPAKOVÁNÍ", "Zkrácení a úplný návrat je jedno opakování."),
]
builder.STEP_TEXTS = [
    ("KROK 1", "VÝCHOZÍ POZICE", "Lehni si na záda, nohy zvedni do tabletop a ruce lehce polož za hlavu. Lokty nech otevřené.", builder.START),
    ("KROK 2", "DVOJITÉ ZKRÁCENÍ", "S výdechem zvedni lopatky, přitáhni kolena k hrudníku a pánev mírně nadzvedni.", builder.HERO),
    ("KROK 3", "POMALÝ NÁVRAT", "S nádechem vrať trup, pánev i nohy kontrolovaně do START bez švihu a tahání za hlavu.", builder.START),
]
builder.STEP_BREATH = "Vydechuj při dvojitém zkrácení. Nadechuj se při kontrolovaném návratu."
builder.STEP_WATCH = builder.GUIDE_WATCH
builder.STEP_SUBTITLE = "DVOJITÁ ZKRACOVAČKA / Double Crunch"


if __name__ == "__main__":
    builder.main()
