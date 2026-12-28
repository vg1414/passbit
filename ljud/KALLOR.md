# Var ljuden kommer ifrån

Allt är inspelat och gratis. Filerna görs av `gor.sh` från originalen.

| Fil | Original | Licens |
|---|---|---|
| `musik-1.mp3` | Gymnopedie No. 1, Erik Satie, inspelad av Kevin MacLeod (incompetech.com) | CC BY 4.0 |
| `musik-2.mp3` | Gymnopedie No. 2, samma | CC BY 4.0 |
| `musik-3.mp3` | Gymnopedie No. 3, samma | CC BY 4.0 |
| `musik-4.mp3` | Meditation Impromptu 02, Kevin MacLeod | CC BY 4.0 |
| `c4.mp3`, `g4.mp3`, `d5.mp3` | Vibrafon med mjuka klubbor, [VCSL](https://github.com/sgossner/VCSL) (`Vibes_soft_C3`, `G3`, `D4`, alla `_v2_rr1_Main`) | CC0 |
| `tapp.mp3` | `bookPlace2` ur [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) av Kenney | CC0 |

CC BY 4.0 kräver att upphovsmannen och ändringarna står i appen. Det gör de längst ner i rutan Ljud. Ändringar: nivån utjämnad, diskanten dämpad, lägre kvalitet för mindre filer.

## Regler för nya ljud
- Lugnt och harmoniskt, inget som sticker ut (David). Musiken har 0,9–1,4 anslag i sekunden. Låtar över två valdes bort.
- En ny låt behöver sin tonart i `LATAR` i `js/ljud.js` (`ton`, halvtoner från C-dur), annars klingar effekterna fel mot den.
- `test/ljud.test.cjs` spelar in ljudet ur appen och skriver ut hur starkt det är.
