# Heli-Fight

## What This Is

Przeglądarkowy symulator walki helikopterami w 3D dla dwóch graczy na split-screen. Gra łączy uproszczoną fizykę lotu (sim-lite: pochylanie, inercja, ale fun-first) z dynamiczną walką powietrzną i atakami naziemnymi. Wykonana w czystym JavaScript/HTML z WebGL (Three.js), bez backendu — jeden plik HTML do otwarcia w przeglądarce.

## Core Value

Dwóch graczy na jednym ekranie może prowadzić satysfakcjonującą walkę helikopterami w 3D z przyjemnymi do sterowania maszynami i pełnym arsenałem broni.

## Requirements

### Validated

- [x] Renderowanie 3D split-screen (dwa viewporty obok siebie)
- [x] Sim-lite fizyka helikoptera (pochylanie, inercja, kolektyw uproszczony)
- [x] 2-3 klasy helikopterów low-poly (szybki/ciężki/średni) z różnymi statystykami
- [x] Ładne low-poly modele helikopterów generowane proceduralnie w kodzie
- [x] Pełny arsenał: karabin maszynowy, rakiety
- [x] Proceduralnie generowany teren (góry, doliny, budynki)
- [x] System punktowy: fragi za zestrzelenie przeciwnika + punkty za cele naziemne
- [x] Sterowanie klawiaturą split (WASD + strzałki, osobne klawisze do broni)
- [x] Pełny HUD: zdrowie, amunicja, punkty, radar/minimapa, celownik, altitude
- [x] Kolizje z terenem i budynkami
- [x] Efekty wizualne: wybuchy, smugi pocisków, ogień z silnika
- [x] Respawn po zestrzeleniu

### Active

(None — v1.0 complete)

### Out of Scope

- Multiplayer sieciowy — to gra lokalna na jednym ekranie
- Dźwięk / muzyka — fokus na wizualach i mechanice w v1
- Kampania / single player AI — wyłącznie PvP
- Mobile / touch controls — desktop z klawiaturą
- Backend / serwer — statyczna strona HTML

## Context

- Gra przeglądarkowa — musi działać wydajnie na średnim sprzęcie, celujemy w 60fps dla obu viewportów
- Three.js jako silnik 3D — najpopularniejszy, najlepiej udokumentowany WebGL framework
- Low-poly estetyka — nie tylko styl wizualny, ale też wymóg wydajnościowy (dwa viewporty = podwójne renderowanie)
- Proceduralny teren — każda rozgrywka na innej mapie, zwiększa replayability
- Klasy helikopterów dają taktyczny wybór: szybki (łatwy do trafienia ale zwinny), ciężki (dużo HP, wolny, mocna broń), średni (balans)
- Split keyboard (WASD vs strzałki) to sprawdzony schemat dla lokalnego multiplayer

## Constraints

- **Tech stack**: Czysty JavaScript + HTML + Three.js — żadnych frameworków, bundlerów, typescripta. Jeden plik lub kilka plików statycznych
- **Wydajność**: Musi utrzymywać 60fps z dwoma viewportami na średnim GPU. Low-poly to konieczność, nie tylko styl
- **Input**: Klawiatura standardowa — oba zestawy klawiszy muszą działać jednocześnie bez ghostingu na typowej klawiaturze
- **Brak zależności runtime**: Jedyna zewnętrzna zależność to Three.js (z CDN)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Three.js jako silnik 3D | Najpopularniejszy WebGL framework, ogromna dokumentacja, łatwy start | **Validated** — r183 CDN, stable 60fps dual-viewport |
| Low-poly estetyka | Wydajność (2x render) + ładnie wygląda + łatwe do generowania w kodzie | **Validated** — procedural geometry, InstancedMesh for buildings |
| Proceduralny teren | Replayability + brak potrzeby modelowania map ręcznie | **Validated** — seeded Simplex noise, unique maps per seed |
| Sim-lite fizyka | Balans między satysfakcją z lotu a dostępnością rozgrywki | **Validated** — arcade-sim hybrid with gravity/thrust/drag/tilt |
| Split keyboard zamiast gamepadów | Prostsze do implementacji, nie wymaga gamepadów | **Validated** — WASD + arrows, polling-based, no ghosting issues |
| System punktowy zamiast deathmatch | Więcej taktyki — można zdobywać punkty za cele naziemne zamiast walczyć wprost | **Validated** — frag + ground kill scoring, match timer, win conditions |

---
*Last updated: 2026-03-21 — v1.0 milestone complete*
