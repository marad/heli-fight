# Heli-Fight

## What This Is

Przeglądarkowy symulator walki helikopterami w 3D dla dwóch graczy na split-screen. Gra łączy uproszczoną fizykę lotu (sim-lite: pochylanie, inercja, ale fun-first) z dynamiczną walką powietrzną i atakami naziemnymi. Wykonana w czystym JavaScript/HTML z WebGL (Three.js), bez backendu — jeden plik HTML do otwarcia w przeglądarce.

## Core Value

Dwóch graczy na jednym ekranie może prowadzić satysfakcjonującą walkę helikopterami w 3D z przyjemnymi do sterowania maszynami i pełnym arsenałem broni.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Renderowanie 3D split-screen (dwa viewporty obok siebie)
- [ ] Sim-lite fizyka helikoptera (pochylanie, inercja, kolektyw uproszczony)
- [ ] 2-3 klasy helikopterów low-poly (szybki/ciężki/średni) z różnymi statystykami
- [ ] Ładne low-poly modele helikopterów generowane proceduralnie w kodzie
- [ ] Pełny arsenał: karabin maszynowy, rakiety, bomby naziemne
- [ ] Proceduralnie generowany teren (góry, doliny, budynki)
- [ ] System punktowy: fragi za zestrzelenie przeciwnika + punkty za cele naziemne
- [ ] Sterowanie klawiaturą split (WASD + strzałki, osobne klawisze do broni)
- [ ] Pełny HUD: zdrowie, amunicja, punkty, radar/minimapa, celownik, altitude
- [ ] Kolizje z terenem i budynkami
- [ ] Efekty wizualne: wybuchy, smugi pocisków, ogień z silnika
- [ ] Respawn po zestrzeleniu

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
| Three.js jako silnik 3D | Najpopularniejszy WebGL framework, ogromna dokumentacja, łatwy start | — Pending |
| Low-poly estetyka | Wydajność (2x render) + ładnie wygląda + łatwe do generowania w kodzie | — Pending |
| Proceduralny teren | Replayability + brak potrzeby modelowania map ręcznie | — Pending |
| Sim-lite fizyka | Balans między satysfakcją z lotu a dostępnością rozgrywki | — Pending |
| Split keyboard zamiast gamepadów | Prostsze do implementacji, nie wymaga gamepadów | — Pending |
| System punktowy zamiast deathmatch | Więcej taktyki — można zdobywać punkty za cele naziemne zamiast walczyć wprost | — Pending |

---
*Last updated: 2026-03-21 after initialization*
