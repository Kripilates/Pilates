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

builder.START = BASE / "single_leg_stretch_start.png"
builder.HERO = BASE / "single_leg_stretch_hero.png"
builder.GUIDE = BASE / "single_leg_stretch_guide_card_v01.png"
builder.STEP = BASE / "single_leg_stretch_step_by_step_v01.png"
builder.EXPECTED_HASHES = {
    builder.START: "f4674ab66924a4fdeb32b8e850a5f6bfd3091c7f9a8469c93ad7912c1b74859d",
    builder.HERO: "a149776f437a68f0fe60ec808d652dd5e8d05f84281ebd6d84370a993ec69cc5",
}
builder.TITLE = "STŘÍDAVÉ NATAHOVÁNÍ NOHOU"
builder.SUBTITLE = "Single Leg Stretch"
builder.DESCRIPTION = "Posiluje střed těla při plynulém střídání nohou a stabilní pánvi."
builder.PILLS = ("Břicho", "Bez pomůcky")
builder.GUIDE_HOW = [
    ("1", "Lehni si na záda, zvedni hlavu a lopatky. Jedno koleno přitáhni k hrudníku a ruce polož na holeň."),
    ("2", "Druhou nohu natáhni přibližně pod úhlem 45° nad podložkou. Pánev drž stabilní."),
    ("3", "Plynule vystřídej nohy i úchop rukou. Výšku trupu udrž po celou dobu stejnou."),
]
builder.GUIDE_WATCH = (
    "Nezvedej ramena k uším, nehýbej pánví a nespouštěj nataženou nohu níž, než zvládneš bez prohnutí beder."
)
builder.GUIDE_MINI = [
    ("START", "Jedno koleno u hrudníku", builder.START),
    ("VÝMĚNA", "Nohy a ruce se vystřídají", builder.HERO),
    ("POKRAČUJ", "Plynule střídej strany", builder.START),
]
builder.GUIDE_INFO = [
    ("breath", "DECH", "Dýchej plynule v rytmu střídání nohou."),
    ("focus", "ZAMĚŘ SE", "Pánev drž stabilní a trup ve stejné výšce."),
    ("repeat", "OPAKOVÁNÍ", "Vystřídej nohy plynule bez švihu."),
]
builder.STEP_TEXTS = [
    ("KROK 1", "VÝCHOZÍ POZICE", "Zvedni hlavu a lopatky. Jedno koleno přitáhni k hrudníku a ruce polož na holeň pod kolenem.", builder.START),
    ("KROK 2", "PROTAŽENÍ NOHY", "Druhou nohu natáhni přibližně pod úhlem 45° nad podložkou. Pánev drž stabilní.", builder.START),
    ("KROK 3", "PLYNULÉ STŘÍDÁNÍ", "Vystřídej polohu nohou i odpovídající úchop rukou. Výšku trupu udrž stejnou.", builder.HERO),
]
builder.STEP_BREATH = "Dýchej plynule a pravidelně v rytmu kontrolovaného střídání nohou."
builder.STEP_WATCH = builder.GUIDE_WATCH
builder.STEP_SUBTITLE = "STŘÍDAVÉ NATAHOVÁNÍ NOHOU / Single Leg Stretch"


if __name__ == "__main__":
    builder.main()
