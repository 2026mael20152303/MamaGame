(function(root){
 const list=[
  ['x_cibles','Cibles éclair','Rapidité','Clique sur les bulles colorées avant la fin.','#ee5d92','#a22770','Clique ou touche les bulles.'],
  ['x_rugby','Rugby Sprint','Sport','Atteins la ligne adverse en évitant les défenseurs.','#29a56c','#126340','Flèches ou ZQSD pour courir. Espace pour accélérer.'],
  ['x_basket','Basket Précision','Sport','Arrête les jauges au bon moment pour marquer.','#f39a43','#b95830','Clique deux fois pour arrêter la visée puis la puissance dans le vert.'],
  ['x_course','Course Néon','Course','Change de voie pour éviter les obstacles.','#31b6ec','#5550ba','Flèches gauche/droite ou touche la moitié gauche/droite.'],
  ['x_2048','Fusion 2048','Réflexion','Fusionne les nombres jusqu’à 2048.','#e6a544','#ab5e39','Flèches ou glisse sur le plateau pour fusionner.'],
  ['x_simon','Mémoire couleur','Réflexion','Répète une suite de couleurs de plus en plus longue.','#935ce8','#5131aa','Observe la suite, puis touche les couleurs dans le même ordre.'],
  ['x_taquin','Taquin 8','Réflexion','Remets les huit tuiles dans l’ordre.','#3f9bcf','#265eaa','Clique sur une tuile voisine de la case vide.'],
  ['x_dix','Paires de 10','Réflexion','Associe deux nombres dont la somme vaut 10.','#d175c5','#863e9d','Clique sur deux cases dont la somme fait 10.'],
  ['x_laby','Labyrinthe','Réflexion','Trouve la sortie du labyrinthe généré à chaque partie.','#54b99c','#167265','Flèches ou ZQSD pour atteindre la sortie dorée.'],
  ['x_vol','Vol du ballon','Arcade','Garde ton ballon en vol entre les portes.','#53bde2','#3875bc','Clique ou appuie sur Espace pour monter.'],
  ['x_etoiles','Collecte étoiles','Arcade','Ramasse les étoiles et évite les nuages.','#a96ce5','#6b36a4','Flèches ou ZQSD pour déplacer ton collecteur.'],
  ['x_bulles','Bulles couleur','Réflexion','Retire les groupes de bulles de même couleur.','#f078a1','#a32f79','Clique sur une bulle qui touche une couleur identique.'],
  ['x_orbite','Anneau orbital','Arcade','Tourne ton anneau pour intercepter les étoiles.','#6589e8','#4232a8','Flèches gauche/droite ou touche de chaque côté pour tourner.'],
  ['x_gravite','Gravité inverse','Arcade','Inverse la gravité pour passer les obstacles.','#ef6f63','#b13864','Clique ou appuie sur Espace pour inverser la gravité.'],
  ['x_chrono','Chrono 5','Rapidité','Arrête le chronomètre au plus près de cinq secondes.','#e8a43d','#bb6624','Clique pour démarrer, puis arrête-toi à 5 secondes.'],
  ['x_nuages','Slalom nuages','Course','Évite les nuages pendant ta descente.','#60aee4','#425cb1','Flèches gauche/droite ou glisse pour éviter les nuages.'],
  ['x_tri','Tri des formes','Rapidité','Choisis la forme demandée avant qu’elle change.','#e77955','#b23b6b','Clique sur la forme qui correspond au modèle.'],
  ['x_golf','Mini Golf','Sport','Envoie la balle dans le trou avec le moins de coups.','#57b77b','#237050','Clique sur la balle, tire en arrière et relâche pour la lancer.'],
  ['x_pile','Tour de blocs','Arcade','Empile les blocs mobiles pour construire la tour.','#bd75ec','#7640b6','Clique ou appuie sur Espace pour poser un bloc.']
 ];
 list.push(['w_sandbox_0','Monde en blocs','Simulation','Construis ton monde en blocs, explore et sauvegarde tes créations.','#50aa75','#246c61','Choisis un bloc puis touche une case pour construire. Passe en mode retirer pour enlever un bloc. Utilise les flèches pour explorer.']);
 list.push(['w_cards_0','Duel de cartes','Cartes','Choisis tes cartes et affronte le jeu en dix manches.','#d58347','#8a3c77','Choisis une carte dans ta main. La plus forte remporte la manche.']);
 list.push(['v_nova','Frontière Nova','Arcade','Explore une arène futuriste à la première personne et pilote des véhicules flottants.','#5474c8','#6b388f','Avance et tourne avec les flèches ou ZQSD. Glisse pour regarder, touche pour valider une cible. E ou Véhicule pour monter et descendre. Espace valide une cible.']);
 const catalog=list.map(([id,title,cat,desc,a,b,help])=>({id,title,cat,desc,colors:[a,b],help}));
 if(typeof module!=='undefined'&&module.exports)module.exports=catalog;
 else root.MAMA_EXTRA_GAMES=catalog;
})(globalThis);
