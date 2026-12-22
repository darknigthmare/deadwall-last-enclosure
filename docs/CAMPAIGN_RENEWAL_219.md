# Nouveautés des campagnes plus anciennes (K24)

Une campagne commencée avant un système peut l'adopter. Le joueur ouvre un lot depuis la fiche « Nouveautés de la campagne »
(carnet, groupe D-17). La décision se prend au dépôt, à pied et au calme. Elle est gratuite et sans retour. Rien ne s'ouvre seul.
Code : `src/campaign-renewal219.js`, table `C.CampaignRenewal219Rules`, test `tests/campaign-renewal219.test.cjs`.

## Inventaire

Seuls figurent les modules inactifs dans une sauvegarde qui n'a pas leur clé. Les autres identifiants de la liste blanche
(`fortification`, `survival`, `campaign`, `vertical175`, `fallback217`…) sont déjà actifs dans toutes les campagnes.

| Module | Classement | Lot | Condition ou réglage de départ |
|---|---|---|---|
| `balance217` | tel quel | cité | Un plan de vague déjà tiré n'est pas recalculé. |
| `cityWater215`, `cityLaws217` | tel quel | cité | Par leur `activate()`. |
| `cityWater219` | condition | cité | Après `cityWater215`. |
| `unitRemains218`, `corpseChain217`, `citizens218`, `companionWounds219`, `ageGoals218` | tel quel | cité | Compteurs à zéro. |
| `cityLaws219` | condition | cité | Après `cityLaws217` et `unitRemains218`. |
| `earthworks217`, `groundworks219`, `breach217`, `cityRadio217`, `districtCommand219`, `sectors219`, `lastStand219` | tel quel | défense | — |
| `abominations217` | condition | horde | Aucune Meneuse pendant la vague en cours. |
| `abominationsSiege217`, `giantRoles219`, `tide219`, `hordeMass219` | tel quel | horde | — |
| `regionAbominations219` | condition | horde | Après `abominations217`. |
| `weather193` | tel quel | région | Par son `activate()`. |
| `seasons219` | condition | région | L'année commence au printemps à la vague en cours (`from`, clé facultative). |
| `biome217` | tel quel | région | Relevé pur du monde existant. |
| `biomeNature219` | condition | région | Production et nature seulement ; gisements inchangés (`deposits: 'neutral'`). |
| `singular219`, `outposts217`, `roads219` | tel quel | région | Lieux déjà générés ; rien n'est écrit dans le monde. |
| `factions217`, `factions219`, `factionCombat219` | condition | vivants | Par leur `activate()`. Premier sabotage des Éteints repoussé d'un intervalle. |
| `greatWorks217`, `greatWorks219` | condition | ouvrages | Âge exigé par `greatWorks219.activateQuote()`. |
| `forage193` | sur sa fiche | — | Coûte quatre rations du sac : reste hors des lots gratuits. |
| `remarkable217`, `sitePrizes219` | **fermé** | — | Un nid change les occupants, leurs identifiants et le butin de lieux déjà visités. |
| Richesse des gisements (`biomeNature219`) | **fermé** | — | Fixée à la fondation. |
| `openworld217`, `openlife217`, `openlife218`, `quarterDecor218` | **fermé** | — | Autre génération, autre carte. |

## Contrat

- **Tout ou rien.** Les états des modules sont relevés avant. Après l'ouverture, tout ce que la sauvegarde contient hors du lot
  est comparé, puis la sauvegarde est validée. Au moindre écart, l'état relevé est rendu.
- **Aucun état propre.** Un lot est ouvert quand ses modules sont actifs. La sauvegarde ne reçoit aucune clé pour la fiche.
- **Fiche.** Elle n'est pas enregistrée dans `g.expansions` : `src/expansion-ui.js` l'ajoute quand `visible()` est vrai. Une
  campagne neuve ne la voit donc pas, et le contrat 196 reste entier.

## Ajouter un module

Ajouter son identifiant à un lot dans `C.CampaignRenewal219Rules`, après ceux dont il dépend. Son `activate()` est appelé s'il
existe, sinon son `reset()`. Si l'état d'une campagne neuve frapperait d'un coup une campagne avancée, ajouter une ligne à
`ADJUST`. Le test d'inventaire échoue tant qu'un module inactif par défaut n'est pas classé.
