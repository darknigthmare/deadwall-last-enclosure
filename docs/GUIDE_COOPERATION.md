# Guide joueur — Coopération hôte/invité

1. **Lancer le relais** sur une machine joignable par tous les joueurs : `npm run coop` (port 4290 par défaut), ou
   `PORT=<port> node scripts/coop-server.mjs`.
2. **Héberger** : en partie, ouvrir le menu de pause, section « COOPÉRATION · OUVRIR MA CITÉ ». Saisir l'adresse du relais
   (`ws://<machine>:4290`), cliquer « OUVRIR MA CITÉ » et donner le code affiché (8 caractères). Un bandeau rappelle le code
   et le nombre d'invités. « FERMER LA CITÉ » renvoie les invités ; ils n'emportent rien.
3. **Rejoindre** : au menu principal, « COOPÉRATION · REJOINDRE UNE CITÉ » ; saisir l'adresse du relais, le code et un nom,
   choisir un rôle — « Responsable de district » (tenir la cité) ou « Chef de sortie » (explorer la région, un seul à la
   fois, pas sur une carte « Sans bord ») —, puis « REJOINDRE ». Tous les joueurs doivent avoir la même version du jeu, et le
   relais aussi : une version différente est refusée avec un message, rechargez alors la page.
4. **Commandes de l'invité** : ZQSD/WASD pour se déplacer, souris pour viser, clic gauche pour tirer, F (ou clic droit) pour
   un signal, 1 à 8 pour tenir un district, 0 pour n'en tenir aucun, Échap ou « QUITTER LA CITÉ » pour partir. On peut
   revenir avec le même code.
   **Vues** : la cité s'affiche en 2,5D ; V (ou le bouton « VUE ») passe en FPS depuis les yeux de l'avatar (souris pour
   tourner, ZQSD pour marcher selon le regard), puis en vue de dessus. Sans WebGL, la vue FPS repasse d'elle-même sur la vue
   de dessus. Les trois vues montrent aussi les gisements, les cadavres, les véhicules et les géants de siège ; la 2,5D et le
   FPS montrent les amas au pied des murs et le relief des cartes « Sans bord ».
   **Chef de sortie** : ZQSD pour marcher, clic pour tirer, E tenu pour fouiller le lieu voisin ; revenir aux portes de D-17
   verse le sac au dépôt. L'hôte le voit sur l'atlas, et sur sa vue et sa minicarte quand il est lui-même en région.
5. **Règles** : trois invités au plus. L'hôte reste le Commandant unique (construction, lois, ordres, dépenses). Tant qu'un
   invité est assis, la pause et les dossiers n'arrêtent plus le temps, sauf l'introduction rejouée et la relève d'un
   Commandant mort (l'invité en est averti) ; un onglet d'hôte caché continue au ralenti puis
   ferme la session au bout de 90 s. L'avatar d'invité n'est pas sauvegardé : il réapparaît au dépôt.
6. **Coupure** : un invité perdu garde son siège et son rôle 45 s et revient seul, onglet rechargé compris. L'hôte qui perd le
   relais réessaie 30 s avec le même code.

Limites : le chef de sortie ne monte pas aux étages, ne conduit pas et ne voit pas la faune ; il est refusé sur une carte
« Sans bord ».
