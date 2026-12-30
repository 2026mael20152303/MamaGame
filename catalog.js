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
 const missions=[
  ['Territoires', 'flood', 'Frontière d’azur|Vallée rouge|Archipel solaire|Plateau givré|Cap émeraude|Dunes violettes|Delta côtier|Cité des brumes|Colline boréale|Îles corail', 'Relie les régions de même couleur depuis ton territoire.', 'Choisis une couleur en bas pour agrandir ton territoire. Remplis la carte en 18 coups.'],
  ['Ravitaillement', 'pipes', 'Port du Nord|Station désert|Bastion bleu|Dépôt lunaire|Route des pins|Avant-poste côtier|Camp du glacier|Gare solaire|Fort des dunes|Baie refuge', 'Reconnecte les conduites du dépôt à la base.', 'Clique sur les cases pour tourner les conduites. Relie le départ à l’arrivée.'],
  ['Convoi', 'convoy', 'Route polaire|Passage du canyon|Autoroute grise|Piste de sable|Pont des brumes|Route des collines|Couloir côtier|Chemin nocturne|Piste rouge', 'Guide le convoi entre les obstacles.', 'Flèches gauche et droite ou touche un côté de la piste. Évite les obstacles pendant 45 secondes.'],
  ['Évacuation', 'rescue', 'Village côtier|Île du vent|Quartier givré|Station verte|Cité solaire|Port des nuages|Camp des pins|Vallée orange|Refuge boréal', 'Ramène les balises de secours au refuge.', 'Flèches ou ZQSD pour bouger. Collecte les balises dorées puis ramène-les au refuge vert.'],
  ['Bouclier', 'shield', 'Dôme azur|Station rouge|Base orbitale|Refuge lunaire|Ville émeraude|Port violet|Dôme polaire|Cité corail|Avant-poste solaire', 'Protège le centre des débris avec un bouclier tournant.', 'Flèches gauche et droite ou touche un côté pour tourner le bouclier. Intercepte les débris.'],
  ['Transmission', 'memory', 'Signal boréal|Relais côtier|Station rouge|Code solaire|Réseau des dunes|Signal des pins|Relais violet|Station givrée|Canal émeraude', 'Mémorise les signaux de la mission.', 'Observe les quatre signaux puis reproduis la suite en touchant les cases.'],
  ['Gestion de base', 'budget', 'Camp du Nord|Base désert|Port solaire|Refuge givré|Station des pins|Dôme vert|Cité du delta|Bastion violet|Camp côtier', 'Répartis les ressources pour satisfaire les besoins de la base.', 'Ajuste les trois réserves avec les boutons − et +, puis valide la répartition demandée.'],
  ['Relais', 'route', 'Montagne bleue|Zone des brumes|Plateau solaire|Île givrée|Frontière verte|Canyon rouge|Désert violet|Baie boréale|Côte corail', 'Trouve le chemin jusqu’au relais en évitant les zones fermées.', 'Flèches ou ZQSD pour atteindre la sortie dorée. Les cases sombres sont interdites.']
 ];
 missions.forEach(([kind,mode,names,desc,help],m)=>names.split('|').forEach((name,i)=>{
  if(mode==='budget'&&i>=3)return;
  let colors=[['#329c94','#17616e'],['#dc9554','#885533'],['#648ad8','#3a4b9d'],['#a176d4','#603a95']][(m+i)%4];
  list.push(['w_'+mode+'_'+i,kind+' · '+name,'Stratégie',desc,...colors,help]);
 }));
 ['Stand néon','Cibles mobiles','Reflets rapides','Anneaux de précision','Couleurs flash','Défi sans erreur'].forEach((name,i)=>{
  list.push(['w_target_'+i,'Tir sur cibles · '+name,'Rapidité','Vise les cibles virtuelles et touche-les avant la fin.','#e46191','#7744bc','Clique ou touche les cibles. Suis la couleur demandée et évite les cibles interdites.']);
 });
 const catalog=list.map(([id,title,cat,desc,a,b,help])=>({id,title,cat,desc,colors:[a,b],help}));
 if(typeof module!=='undefined'&&module.exports)module.exports=catalog;
 else root.MAMA_EXTRA_GAMES=catalog;
})(globalThis);
