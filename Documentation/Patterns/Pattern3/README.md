*Lire en [anglais](README_EN.md).*

# Catalogue de patterns de conception pour systèmes d'agents IA

Un catalogue vivant de **26 patterns** de conception pour systèmes d'agents IA, décrits dans le format du *Design Patterns* du Gang of Four : un couple problème/solution nommé, classé sur deux axes, décrit par une fiche à rubriques fixes.

L'objectif du projet est de **maintenir ce catalogue dans la durée** — le champ des systèmes agentiques bouge vite, les patterns se stabilisent, se renomment, fusionnent. Le dépôt est structuré pour que cette maintenance reste peu coûteuse et pour que les deux versions linguistiques ne divergent pas.

> Le catalogue est un instrument de conception, pas une prescription. Comme chez le GoF, ce qui compte est moins le nombre de patterns appliqués que la capacité à nommer le problème qu'on a — et de constater, souvent, que B1 et A2 suffisent.

## Lire le catalogue

| | Version web | Source Markdown |
|---|---|---|
| Français | [`docs/fr/index.html`](docs/fr/index.html) | [`content/fr/catalog.md`](content/fr/catalog.md) |
| English | [`docs/en/index.html`](docs/en/index.html) | [`content/en/catalog.md`](content/en/catalog.md) |

Les versions web s'ouvrent directement depuis le disque (`file://`, aucun serveur requis) et ajoutent au Markdown un rail d'index collant avec les 26 patterns groupés par famille, la surbrillance du pattern courant au défilement, les 35 diagrammes rendus via Mermaid et la coloration syntaxique des 28 exemples Python. Le Markdown reste la référence pour la lecture en diff, la recherche plein texte et la citation.

## Les deux axes

Transposition directe de la classification du GoF (`création / structure / comportement` × `classe / objet`).

| Propos | Ce que le pattern traite |
|---|---|
| **A · Cognitif** | comment l'agent produit une décision |
| **B · Structurel** | comment on compose contexte, outils et mémoire |
| **C · Collaboratif** | comment plusieurs agents se répartissent le travail |
| **D · Opérationnel** | comment le système reste fiable et s'améliore |

| Portée | Résolution |
|---|---|
| **Intra-agent** | dans une seule boucle, fixé à la conception du harnais |
| **Inter-agents** | par composition à l'exécution, recomposable dynamiquement |

## Les 26 patterns

| A · Cognitifs | B · Structurels | C · Collaboratifs | D · Opérationnels |
|---|---|---|---|
| A1 Reflex Agent | **B1 Augmented LLM** | C1 Sequential Chaining | D1 Verification Loop |
| **A2 ReAct** | B2 Tool-Skill | C2 Routing | D2 Guardrails |
| A3 Planner-Executor | B3 Semantic & Hierarchical Tool Selection | C3 Parallelization | D3 Human Checkpoint |
| A4 Query Decomposition | B4 Code-Action | C4 Orchestrator-Workers | D4 Event-Driven Trigger |
| A5 Reflection | B5 Context Engineering | C5 Blackboard & Swarm | D5 Durable Execution |
| A6 Tree Search over Plans | B6 Tiered Memory | C6 Debate & Actor-Critic | D6 Trace-Driven Improvement Loop |
| | B7 Bounded Agent Context | | D7 Model Routing & Right-Sizing |

**B1** est la brique de base, **A2** le pattern racine. Les noms restent en anglais dans les deux versions : ce sont des noms propres de patterns, les traduire casserait le vocabulaire d'équipe que le catalogue cherche à établir.

Chaque fiche suit les rubriques : `Intention` · `Alias` · `Motivation` · `Applicabilité` · `Structure` · `Participants` · `Conséquences (+ / −)` · `Implémentation` · `Exemple de code` · `Utilisations connues` · `Patterns apparentés`.

## Contribuer

**Les seuls fichiers à éditer sont les deux `content/<lang>/catalog.md`.** Les pages HTML sont des artefacts générés — toute modification directe dans `docs/` sera écrasée au build suivant.

```bash
python3 build.py            # régénère docs/en/index.html et docs/fr/index.html
python3 build.py --check    # échoue si un HTML est périmé ou si FR et EN divergent
```

Aucune dépendance : bibliothèque standard Python 3 uniquement. Marked et Mermaid sont servis depuis `docs/vendor/`, pas depuis un CDN.

Après toute modification du contenu, lancer `build.py` et **committer les fichiers `docs/` régénérés** avec le Markdown : ils constituent la version publiable.

### La règle de parité

`build.py --check` compare la signature structurelle des deux langues — nombre de titres à chaque niveau, liste des identifiants A1–D6, nombre de diagrammes et d'exemples de code — et sort en code 1 à la moindre divergence. C'est le garde-fou principal du dépôt : une contribution qui n'ajoute une fiche que dans une langue est refusée par le contrôle.

### Vérifications automatiques

Le pipeline [`.gitlab-ci.yml`](.gitlab-ci.yml) rejoue les contrôles à chaque push et sur chaque merge request. Les quatre jobs de vérification sont indépendants et s'exécutent en parallèle : la MR indique d'emblée tout ce qui bloque, plutôt qu'un problème à la fois.

| Job | Ce qu'il vérifie |
|---|---|
| `structure` | parité FR/EN du catalogue et des README, fraîcheur des pages `docs/`, présence des bibliothèques |
| `licences` | présence et intégrité des deux licences, en-têtes SPDX des fichiers concernés |
| `hygiene` | liens markdown relatifs, fichiers parasites versionnés, fins de ligne, saut de ligne final |
| `dco` | chaque commit apporté porte un `Signed-off-by` correspondant à son auteur |

Un cinquième job, `pages`, publie `docs/` sur GitLab Pages. Il ne tourne que sur la branche par défaut et dépend de `structure` : une page périmée ou une divergence FR/EN empêche la mise en ligne.

Tout est rejouable en local avant de pousser, sans rien installer :

```bash
python3 build.py --check    # job structure
python3 ci/checks.py        # jobs licences et hygiene
```

### Ajouter ou modifier un pattern

1. Éditer les **deux** `content/<lang>/catalog.md`, en gardant le titre `#### <ID> · <Nom> *(famille, portée)*` — c'est ce motif que le rail de navigation analyse pour construire l'index et les ancres `#p-A1`…`#p-D6`.
2. Respecter les rubriques fixes ; c'est ce qui rend les patterns comparables entre eux.
3. Lancer `python3 build.py` et vérifier que la parité passe au vert.

Les chiffres affichés dans le rail (26 patterns, 35 diagrammes, 28 exemples) sont comptés dans le document au build : ils ne peuvent pas devenir obsolètes.

### Conventions des exemples de code

Les exemples sont minimaux mais structurellement fidèles : ils montrent la forme du pattern, pas un harnais de production. LangGraph / LangChain 1.x est utilisé là où le pattern correspond à une primitive du framework ; ailleurs, du Python simple avec le plus petit mock possible. Voir la section 4 du catalogue pour le détail et le stub `FakeModel` partagé.

## Structure du dépôt

```
content/<lang>/catalog.md    source unique, seuls fichiers édités
template/catalog.html        mise en page et rail de navigation, communs aux deux langues
template/strings.json        libellés d'interface propres à chaque langue
template/index.html          page d'accueil bilingue du site publié
build.py                     génération + contrôle de parité
ci/checks.py                 licences, liens, propreté du dépôt
.gitlab-ci.yml               pipeline de vérification et publication
docs/index.html              artefact généré : accueil, choix de la langue
docs/<lang>/index.html       artefacts générés, publiables
docs/vendor/                 marked et mermaid, épinglés — voir ci-dessous
```

`docs/vendor/` est la seule partie de `docs/` que `build.py` ne génère pas : marked et mermaid y sont versionnés tels quels. Les pages les chargent en relatif au lieu d'un CDN, ce qui les rend lisibles hors ligne et indépendantes d'un tiers. `build.py` refuse de terminer si l'une des deux manque. Elles ne bougent qu'en cas de changement de version — mermaid pèse 3,2 Mo, d'où le choix de les servir en fichiers séparés plutôt que de les intégrer aux pages, qui seraient alors réécrites entièrement à chaque modification du catalogue.

Le template est partagé : une modification du CSS ou de la navigation se fait une fois et vaut pour les deux langues. Seules cinq valeurs varient d'une langue à l'autre (`lang`, titre, en-tête du rail, ligne de sous-titre, libellés des familles), toutes dans `strings.json`.

## Sources

Le format des fiches et le principe de classification à deux axes viennent de Gamma, Helm, Johnson & Vlissides, *Design Patterns* (Addison-Wesley, 1994). Le contenu s'appuie notamment sur *Building Applications with AI Agents* (Albada, O'Reilly, 2025), *Building Effective Agents* (Anthropic, 2024), *Agentic Design Patterns* (Ng, DeepLearning.AI, 2024), les publications LangChain sur le loop engineering et les middlewares, et la littérature ReAct / Tree of Thoughts / Reflexion / Multi-Agent Debate / CodeAct.

La bibliographie complète figure en section 8 de chaque version du catalogue.

## Licence

Le dépôt est sous double licence, selon la nature du matériau.

| Matériau | Licence | Fichier |
|---|---|---|
| Prose du catalogue — `content/**/*.md`, hors blocs de code | **CC BY-SA 4.0** | [`LICENSE`](LICENSE) |
| Exemples de code du catalogue, `build.py`, `template/` | **MIT** | [`LICENSE-CODE`](LICENSE-CODE) |

Ce partage est délibéré. Le **partage à l'identique** de CC BY-SA garantit que le catalogue, ses traductions et toute republication restent ouverts et créditent leurs auteurs. Les **exemples de code**, eux, existent pour être copiés dans ton projet : les soumettre au copyleft découragerait précisément l'usage qu'ils servent, d'où la licence MIT, permissive.

Les pages générées dans `docs/` combinent les deux : le texte du catalogue reste sous CC BY-SA, la mise en page et les scripts sous MIT. Un en-tête de commentaire le rappelle en tête de chaque page.

### Réutiliser la prose

CC BY-SA 4.0 vous autorise à partager et adapter le catalogue, y compris commercialement, à trois conditions : **créditer**, **signaler les modifications**, et **rediffuser sous la même licence**. Forme de crédit attendue :

> « Catalogue de patterns de conception pour systèmes d'agents IA », scrumconseil — https://gitlab.com/genaixw/ai-agents-design-patterns — CC BY-SA 4.0. Modifié.

À noter : la classification, les noms de patterns et les idées ne sont pas couverts par le droit d'auteur. Reprendre le vocabulaire (« A2 ReAct », les quatre familles) dans votre documentation n'impose aucune obligation — c'est même l'objectif du catalogue.

### Contributions

Les contributions sont acceptées sous ces mêmes licences. Merci de signer vos commits avec le [Developer Certificate of Origin](https://developercertificate.org/) :

```bash
git commit -s -m "…"
```

Cette signature atteste que vous avez le droit de soumettre votre contribution sous la licence du projet. Elle est plus légère qu'un CLA, et évite d'avoir à recontacter chaque contributeur si les termes devaient évoluer.
