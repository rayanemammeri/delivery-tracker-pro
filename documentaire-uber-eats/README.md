# Comment fonctionne Uber Eats ? Documentaire animé

Vidéo documentaire d'environ 3 min 17 s (1920×1080, 30 i/s, H.264 + AAC) qui explique le parcours d'une commande Uber Eats. On suit la commande du client aux serveurs, puis la grille hexagonale H3, l'attribution au livreur, la préparation en cuisine, la récupération et la livraison.

Tout est généré par du code :
- **Image** : Remotion (React), Three.js pour la ville 3D procédurale, SVG pour les illustrations et interfaces, h3-js pour les vraies cellules H3.
- **Voix off** : synthèse vocale locale (Supertonic 3).
- **Sous-titres** : alignés sur les mots grâce à Whisper.
- **Musique et effets** : synthétisés en Python (numpy/scipy).
- **Assemblage final** : FFmpeg.

## Livrables (`renders/`)

| Fichier | Contenu |
|---|---|
| `documentaire_uber_eats.mp4` | Vidéo finale avec narration, musique et effets. Contient aussi une piste de sous-titres français activable. |
| `documentaire_uber_eats_soustitre.mp4` | Même vidéo, sous-titres incrustés. |
| `documentaire_uber_eats.srt` | Sous-titres français au format SRT. |

## Structure

```
scenes/       S01Order … S10Finale : une scène = un fichier indépendant (Scene-s01 … Scene-s10 dans le Studio)
components/   three/ (ville 3D, caméra, trajets lumineux, plan « conduite »), ui/ (téléphone, personnages, icônes, décors)
animations/   courbes d'animation, aléatoire déterministe, accès à la chronologie (timing.ts)
maps/         ville procédurale + calcul d'itinéraires (city.ts), géométrie 3D, couches H3, globe H3
audio/voice   narration par scène + manifeste (horodatage des phrases et des mots)
audio/music   musique originale (theme.wav)
audio/sfx     effets sonores
subtitles/    .srt et .ass générés depuis la chronologie
timeline/     timeline.json : durée et découpage de chaque scène, calés sur la voix
scripts/      génération voix / chronologie / audio, rendu, assemblage, outils de contrôle
renders/      vidéos finales
Documentary.tsx  enchaînement des scènes (fondus), voix, musique avec atténuation automatique sous la voix
```

## Régénérer

```bash
npm install
npm run studio                        # prévisualiser / modifier une scène (Remotion Studio)
python3 scripts/generate_voice.py     # 1. voix off (nécessite models/, voir plus bas)
npm run timeline                      # 2. chronologie + sous-titres SRT/ASS
npm run audio                         # 3. musique + effets sonores
npm run render:video                  # 4. rendu image (par segments, reprise possible) + mixage audio
npm run assemble                      # 5. FFmpeg : normalisation -16 LUFS, MP4 finaux, SRT
```

Pour changer un texte : modifier `scripts/narration.json`, puis relancer les étapes 1, 2, 4 et 5. Le champ `tts` permet de donner au moteur une graphie phonétique sans changer le sous-titre.

Pour changer une animation : modifier le fichier de la scène, puis relancer les étapes 4 (avec `--force`) et 5. Les instants clés sont calés sur les mots de la narration (`T.word('…')`), si bien que les animations suivent la voix même après une régénération.

Le rendu se fait dans Chromium sans écran, avec WebGL logiciel (`swangle`). Compter environ 45 minutes sur 4 cœurs.

## Voix off : choix et limites

- **ElevenLabs n'est pas configuré** : aucune clé n'était disponible dans l'environnement. Aucun service payant n'a été utilisé.
- **Moteur utilisé** : Supertonic 3 de Supertone, exécuté localement via sherpa-onnx, voix masculine n° 8, vitesse 0,92.
  - Licences : code sous MIT, modèle sous OpenRAIL-M. L'usage commercial est autorisé, sous réserve des restrictions d'usage de la licence.
  - Modèle : https://huggingface.co/Supertone/supertonic-3, à placer dans `models/supertonic3/`.
- **Contrôle qualité** : plusieurs prises (4 à 8) sont générées par phrase. Whisper small (faster-whisper, dans `models/whisper-small/`) les transcrit, et la prise la plus fidèle au texte est retenue.
- **Limites** :
  - La voix est naturelle et posée, mais un peu moins expressive qu'une voix ElevenLabs ou qu'un comédien.
  - Quelques mots demandent une graphie phonétique. Par exemple « d' Uber » : sans l'espace, le moteur prononçait « du Baie ».
  - La synthèse n'est pas déterministe : relancer l'étape 1 donne des prises légèrement différentes.
- **Passer à ElevenLabs plus tard** : il suffit de remplacer les fichiers `audio/voice/sXX.wav` (une phrase par ligne de `narration.json`, 0,6 s de pause entre les phrases), de régénérer `voice_manifest.json`, puis de relancer les étapes 2, 4 et 5.

## Remarques

- **Exactitude technique** : H3 est présenté comme une des technologies géospatiales d'Uber, sans affirmer que toute l'attribution des courses en dépend. Une mention le précise à l'écran.
- **Données fictives** : les valeurs affichées (distances, scores, rémunération, n° de commande, « Le Comptoir Burger ») sont fictives et marquées comme illustrations simplifiées.
- **Marque** : aucun logo officiel n'est reproduit. Les interfaces sont génériques.
- **Licence Remotion** : gratuite pour un particulier ou une entreprise de 3 personnes au plus. Au-delà, une licence entreprise est requise (https://remotion.dev/license).
