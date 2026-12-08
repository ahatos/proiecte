# Voturi parlamentare 2025–2026: disciplina de grup și legile care au divizat partidele

Dashboard static despre comportamentul de vot din Parlamentul României, 1 ianuarie 2025 – 25 noiembrie 2026.

**Ce conține**

- disciplina de vot a fiecărui grup parlamentar și a fiecărui parlamentar (Camera Deputaților, Senat, ședințe comune);
- proiectele cu cel mai divizat vot final pentru PNL, USR, PSD și AUR, pe teme, cu context de presă;
- apropierile de vot ale SOS RO, UPR, PACE și neafiliaților față de PNL, USR, PSD și AUR (acord, hartă PCA, evoluție pe trimestre);
- scorul de apropiere al fiecărui parlamentar PNL, USR, PSD și AUR față de celelalte trei partide (model beta-binomial empiric bayesian);
- parlamentarii de Bihor.

**Date**

Toate cifrele provin din listele nominale de vot descărcate de pe [cdep.ro](https://www.cdep.ro/ords/steno/evot2015.data) (2.014 voturi din Cameră și ședințe comune, fără voturile-test) și [senat.ro](https://www.senat.ro/Voturiplen.aspx) (1.367 de voturi din plenul Senatului). Fișierele CSV agregate sunt în `data/`:

| Fișier | Conținut |
|---|---|
| `parlamentari.csv` | voturi exprimate, comparabile și diferite de majoritatea grupului, pe mandat |
| `proiecte.csv` | proiectele cele mai divizante pe partid, cu temă și context de presă |
| `apropiere_*.csv` | acordul blocurilor și al parlamentarilor SOS RO, UPR, PACE, neafiliați cu partidele mari |
| `scor_parlamentari.csv`, `scor_prior.csv` | voturile de departajare pe parlamentar și parametrii modelului beta-binomial |
| `profil_finale.csv` | voturile finale pe legi exprimate, comparabile și diferite de grup, pe mandat |
| `profil_divergente.csv`, `profil_legi.csv` | fiecare vot final pe lege la care un parlamentar a votat altfel decât majoritatea grupului, plus lista acestor voturi (dată, cod, titlu, link) |
| `metodologie.csv` | definiții, surse și corecții |

Metodologia completă e descrisă în pagină (secțiunile „Cum am calculat…” și „Metodologie”).

**Cum se deschide**

Pagina are nevoie de un server web, pentru că încarcă fișierele CSV: GitHub Pages, sau local cu `python3 -m http.server` din acest folder și apoi `http://localhost:8000`. Biblioteca d3 (v7.9.0, licență ISC) e inclusă în `js/`.

Analiză realizată cu Claude (Anthropic), decembrie 2026.
