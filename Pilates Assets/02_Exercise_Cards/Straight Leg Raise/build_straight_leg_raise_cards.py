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

builder.START = BASE / "straight_leg_raise_start.png"
builder.HERO = BASE / "straight_leg_raise_hero.png"
builder.GUIDE = BASE / "straight_leg_raise_guide_card_v01.png"
builder.STEP = BASE / "straight_leg_raise_step_by_step_v01.png"
builder.EXPECTED_HASHES = {
    builder.START: "c6ba230b0dbc603f7c0f683e73612ce4984c9316190ecc184440d7c7466719e8",
    builder.HERO: "f052a0254d4559aa2ac3c9b0ea12fe5262d098c311b3150eeb5f6dc66a4721ad",
}
builder.TITLE = "ZVEDÁNÍ NATAŽENÉ NOHY VLEŽE"
builder.SUBTITLE = "Straight Leg Raise"
builder.DESCRIPTION = "Posiluje přední stranu stehna a ohybače kyčle při stabilní pánvi."
builder.PILLS = ("Stehno a kyčel", "Bez pomůcky")
builder.GUIDE_HOW = [
    ("1", "Lehni si na záda. Jednu nohu pokrč a chodidlo polož na podložku, druhou nohu nech nataženou."),
    ("2", "Zpevni břicho a nataženou nohu zvedni kontrolovaně přibližně do výšky opačného stehna."),
    ("3", "Nohu pomalu spusť zpět bez položení švihem. Dokonči opakování a potom vystřídej strany."),
]
builder.GUIDE_WATCH = (
    "Pánev drž rovně, bedra neprohýbej a pracovní koleno nech po celou dobu natažené."
)
builder.GUIDE_MINI = [
    ("START", "Jedna noha natažená", builder.START),
    ("ZVEDNUTÍ", "Pohyb vychází z kyčle", builder.HERO),
    ("NÁVRAT", "Kontrolovaně dolů", builder.START),
]
builder.GUIDE_INFO = [
    ("breath", "DECH", "Vydechni při zvednutí, nadechni při návratu."),
    ("focus", "ZAMĚŘ SE", "Pánev drž stabilní a koleno natažené."),
    ("repeat", "OPAKOVÁNÍ", "Dokonči dávku na jedné straně, potom nohy vystřídej."),
]
builder.STEP_TEXTS = [
    ("KROK 1", "VÝCHOZÍ POLOHA", "Lehni si na záda. Jednu nohu pokrč a chodidlo opři o podložku, druhou nohu natáhni.", builder.START),
    ("KROK 2", "KONTROLOVANÉ ZVEDNUTÍ", "S výdechem zvedni nataženou nohu z kyčle. Pánev drž rovně a bedra stabilní.", builder.HERO),
    ("KROK 3", "POMALÝ NÁVRAT", "S nádechem spusť nohu kontrolovaně zpět. Po dokončení dávky vystřídej strany.", builder.START),
]
builder.STEP_BREATH = "Vydechni při zvednutí natažené nohy a nadechni se při pomalém návratu."
builder.STEP_WATCH = builder.GUIDE_WATCH
builder.STEP_SUBTITLE = "ZVEDÁNÍ NATAŽENÉ NOHY VLEŽE / Straight Leg Raise"


if __name__ == "__main__":
    builder.main()
