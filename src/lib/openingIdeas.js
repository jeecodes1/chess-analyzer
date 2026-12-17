// Short coaching notes for common openings and their main variations:
// the main idea, the typical plans and pawn breaks, and where each side
// usually castles. Written for club players, not as a replacement for a book.
//
// Shape: { 'Family name': { idea, castling, variations: { 'Variation name': { idea, castling } } } }
// Names match the Lichess opening names used everywhere else in the app.

export const OPENING_IDEAS = {
  'Sicilian Defense': {
    idea: 'Black answers 1.e4 with ...c5, fighting for d4 from the side instead of copying White. After an Open Sicilian (d4 cxd4) Black has an extra centre pawn and a half-open c-file; White gets a lead in development and attacking chances. The games are sharp and unbalanced: White usually attacks the king, Black counterattacks on the queenside along the c-file.',
    castling: 'White: often queenside in the sharpest lines (with f3/g4 pawn storms), otherwise kingside. Black: usually kingside, sometimes delays castling or leaves the king in the centre.',
    variations: {
      'Najdorf Variation': { idea: 'With 5...a6 Black prepares ...e5 or ...e6 and ...b5, controls b5 and keeps every option open. White chooses between the English Attack (Be3, f3, Qd2, g4), 6.Bg5 with f4, or the positional 6.Be2. Black plays for ...b5-b4 and pressure on c-file and e4.', castling: 'White: queenside in the English Attack and 6.Bg5 lines; kingside after 6.Be2. Black: kingside, but often late.' },
      'Dragon Variation': { idea: 'Black fianchettoes the bishop on g7, where it bites down the long diagonal towards White\'s queenside. In the Yugoslav Attack White plays Be3, f3, Qd2, Bc4 and castles long, then storms with h4-h5 to open the h-file. It is a pure race: Black attacks with ...Rc8, ...Ne5-c4 and the exchange sacrifice ...Rxc3.', castling: 'White: queenside (Yugoslav Attack). Black: kingside. Opposite-side castling means both sides race to attack.' },
      'Accelerated Dragon': { idea: 'Black fianchettoes before playing ...d6, hoping to play ...d5 in one go and avoid the Yugoslav Attack. White\'s main try is the Maróczy Bind (c4 and e4), clamping d5 and squeezing Black, who must play patiently with ...d6, ...a5 and ...Nd7-c5.', castling: 'Both sides usually castle kingside; the game is more positional than the Dragon.' },
      'Scheveningen Variation': { idea: 'Black sets up a small, solid centre with pawns on d6 and e6, controlling d5 and e5 and waiting for the right moment for ...d5 or ...e5. White often plays the Keres Attack (g4) or a slower f4, Be3, Qe1-g3 plan against the king.', castling: 'White: queenside in the g4 lines, kingside in classical set-ups. Black: kingside.' },
      'Taimanov Variation': { idea: 'Black plays ...e6 and ...Nc6 with a flexible set-up: ...a6, ...Qc7 and pieces to active squares before committing the d-pawn. Black aims for quick queenside play and sometimes ...Bb4 pins.', castling: 'White: either side; queenside with Be3, Qd2 plans. Black: kingside, often late.' },
      'Kan Variation': { idea: 'Black plays ...e6 and ...a6 and keeps the knights flexible. The bishop can go to c5, b4 or d6, and Black plays ...Qc7, ...b5 and ...Bb7. White often grabs space with c4 (Maróczy-style).', castling: 'Mostly both kingside; Black sometimes delays castling.' },
      'Alapin Variation': { idea: 'White avoids the Open Sicilian with 2.c3, preparing d4 to build a full pawn centre. Black usually hits back at once with ...d5 or ...Nf6, accepting an isolated-pawn type position after the exchanges.', castling: 'Both sides usually castle kingside.' },
      'Closed': { idea: 'White keeps the position closed with Nc3, g3, Bg2, d3 and often f4, planning a slow kingside attack with f4-f5. Black expands on the queenside with ...b5-b4 and uses the strong g7 bishop.', castling: 'Both sides castle kingside.' },
      'Smith-Morra Gambit Accepted': { idea: 'White gives a pawn (2.d4 cxd4 3.c3 dxc3 4.Nxc3) for fast development and open c- and d-files. Black should develop carefully, keep the extra pawn and avoid traps on d6 and f7.', castling: 'Both usually kingside; Black must castle quickly.' },
      'Lasker-Pelikan Variation': { idea: 'This is the Sveshnikov: Black plays ...e5 and ...d6, accepting a hole on d5 and a backward d-pawn in return for active pieces and the bishop pair. White plays for control of d5 (Nd5, c3-c4); Black counterattacks with ...f5.', castling: 'Both castle kingside.' },
      'Nyezhmetdinov-Rossolimo Attack': { idea: 'White plays 3.Bb5 to fight for d5 and often gives the bishop for the c6 knight, doubling Black\'s pawns. White builds slowly with O-O, Re1 and c3/d4; Black uses the bishop pair.', castling: 'Both sides castle kingside.' },
      'Richter-Rauzer Variation': { idea: 'White pins the f6 knight with Bg5 and often castles long, planning f4 and an attack on the kingside. Black has a solid position with ...e6 and ...Be7 and counterattacks on the queenside.', castling: 'White: queenside. Black: kingside or kept in the centre.' },
      'O\'Kelly Variation': { idea: 'With 2...a6 Black waits, aiming to meet 3.d4 with ...cxd4 and ...e5. The best answer is 3.c3 or 3.c4, using the extra tempo.', castling: 'Usually both kingside.' },
      'Moscow Variation': { idea: 'White plays 3.Bb5+ to swap the light-squared bishops and play a quieter game with c3 and d4. Black gets a comfortable, solid position.', castling: 'Both castle kingside.' },
    },
  },
  'French Defense': {
    idea: 'Black plays ...e6 and ...d5 to challenge e4 at once. The price is the light-squared bishop on c8, which is often blocked behind the e6 pawn. When White pushes e5, Black attacks the pawn chain from both ends: ...c5 against d4 and ...f6 against e5.',
    castling: 'White: usually kingside. Black: kingside, but sometimes queenside or leaves the king in the centre in closed lines.',
    variations: {
      'Winawer Variation': { idea: 'With 3...Bb4 Black pins the knight and, after e5 and a3, gives the bishop to double White\'s c-pawns. White gets the bishop pair and attacking chances on the dark squares (Qg4 hitting g7); Black gets a better structure and queenside play.', castling: 'White: often keeps the king in the centre or castles kingside. Black: often queenside or leaves the king on e8, because Qg4 makes kingside castling risky.' },
      'Tarrasch Variation': { idea: 'With 3.Nd2 White avoids the Winawer pin. Black usually chooses ...c5, accepting an isolated d-pawn for free piece play, or ...Nf6 heading for a French pawn chain.', castling: 'Both castle kingside.' },
      'Classical Variation': { idea: 'With 3...Nf6 Black develops and attacks e4. After 4.Bg5 or 4.e5 White builds a space advantage; Black plays ...c5 and ...f6 to break the centre.', castling: 'Both usually kingside; White sometimes queenside in the Steinitz/Alekhine-Chatard lines.' },
      'Advance Variation': { idea: 'White pushes 3.e5, grabbing space and cramping Black. Black attacks the base of the chain at once with ...c5, ...Nc6 and ...Qb6 against d4, and later ...f6 against e5.', castling: 'White: kingside. Black: kingside, sometimes delayed.' },
      'Exchange Variation': { idea: 'After 3.exd5 exd5 the pawn structure is symmetrical and the c8 bishop is freed. Play is calm; the side that develops better and uses the open e-file wins.', castling: 'Either side; opposite-side castling is a common way to unbalance it.' },
      'Rubinstein Variation': { idea: 'Black takes on e4 with 3...dxe4, giving up the centre for a solid, compact position. Black plays ...Nd7, ...Ngf6 and later ...c5 or ...b6 with ...Bb7.', castling: 'Both castle kingside.' },
      'McCutcheon Variation': { idea: 'Black counter-pins with 4...Bb4 against Bg5, leading to sharp play where Black often gives up the bishop pair for pace.', castling: 'Black often castles queenside or stays in the centre.' },
    },
  },
  'Caro-Kann Defense': {
    idea: 'Black plays ...c6 and ...d5, challenging e4 like the French but keeping the c8 bishop free: it usually comes out to f5 or g4 before ...e6. Black accepts less space for a very solid pawn structure and good endgames.',
    castling: 'White: kingside, or queenside in sharp lines. Black: kingside, sometimes queenside in the Classical.',
    variations: {
      'Advance Variation': { idea: 'White plays 3.e5 for space. Black develops the bishop to f5 first, then plays ...e6 and ...c5 to attack d4. White either develops calmly (Short Variation: Nf3, Be2) or attacks the f5 bishop with g4.', castling: 'White: kingside in quiet lines; can castle queenside after g4. Black: kingside.' },
      'Classical Variation': { idea: 'After 3.Nc3 dxe4 4.Nxe4 Bf5 Black develops the bishop with tempo. White plays h4-h5 to gain space and often castles long; Black keeps a solid structure and counterattacks with ...c5.', castling: 'White: queenside in the main line. Black: often queenside too, or kingside.' },
      'Exchange Variation': { idea: 'After exd5 cxd5 the position is symmetrical. White usually plays Bd3, c3 and aims at the kingside; Black plays ...Nc6, ...Bg4 or ...Bf5 and a minority attack with ...b5-b4.', castling: 'Both castle kingside.' },
      'Panov Attack': { idea: 'With c4 White creates an isolated d-pawn position. White plays for active pieces and a kingside attack; Black blockades d5 and plays against the isolated pawn in the endgame.', castling: 'Both castle kingside.' },
      'Two Knights Attack': { idea: 'White develops both knights before choosing a plan. Black\'s best is usually ...Bg4, swapping off a knight and keeping a solid position.', castling: 'Both castle kingside.' },
      'Karpov Variation': { idea: 'Black plays 4...Nd7, preparing ...Ngf6 without allowing doubled pawns. It is the most solid line; Black waits for ...c5 or ...e5.', castling: 'Both castle kingside.' },
      'Bronstein-Larsen Variation': { idea: 'Black takes back with the pawn after Nxf6+ (...gxf6), getting an open g-file and the bishop pair in return for a damaged structure. It is sharper and riskier than the main lines.', castling: 'Black often castles queenside; White kingside.' },
    },
  },
  'Ruy Lopez': {
    idea: 'White develops the bishop to b5, putting pressure on the knight that defends e5. The aim is long-term pressure on Black\'s centre; White plays c3 and d4 to build an ideal centre, and the bishop usually retreats to a4 and b3 to aim at f7.',
    castling: 'Both sides almost always castle kingside.',
    variations: {
      'Closed': { idea: 'After ...Be7 and ...b5, both sides manoeuvre: White plays c3, h3 and d4 and reroutes a knight via d2-f1-g3; Black plays ...Na5 and ...c5 to fight on the queenside.', castling: 'Both castle kingside.' },
      'Morphy Defense': { idea: '3...a6 puts the question to the bishop at once. White usually retreats to a4 and keeps the pin-like pressure, leading to the Closed or Open Ruy Lopez.', castling: 'Both castle kingside.' },
      'Berlin Defense': { idea: 'With 3...Nf6 Black counterattacks e4. In the Berlin endgame the queens come off early; Black loses castling rights but has the bishop pair and an extremely solid position.', castling: 'White: kingside. Black: in the endgame the king stays on e8/d8 and walks to c7 or e7.' },
      'Exchange Variation': { idea: 'White gives up the bishop on c6, doubling Black\'s pawns, and aims for an endgame where the healthy kingside majority matters. Black has the bishop pair and active piece play.', castling: 'White: kingside. Black: often queenside.' },
      'Open': { idea: 'Black takes the e4 pawn with ...Nxe4 for active piece play. White plays d4 and e5 and uses the open lines; the game is lively and tactical.', castling: 'Both castle kingside.' },
      'Marshall Attack': { idea: 'Black gives a pawn with ...d5 for a strong attack against White\'s kingside. White must defend accurately; Black plays ...Bd6, ...Qh4 and swings rooks over.', castling: 'Both castle kingside; Black attacks White\'s king.' },
      'Schliemann Defense': { idea: 'Black plays an early ...f5, a King\'s-Gambit-like counterattack. Sharp and risky; White usually answers with Nc3 or d3.', castling: 'Both usually kingside.' },
    },
  },
  'Italian Game': {
    idea: 'White puts the bishop on c4, aiming at the weak f7 square, and develops quickly. Modern play is slow: c3, d3, h3 and a gradual build-up before d4. Black mirrors with ...Bc5 or ...Be7, ...d6 and ...h6.',
    castling: 'Both sides castle kingside.',
    variations: {
      'Two Knights Defense': { idea: 'Black plays ...Nf6, counterattacking e4. 4.Ng5 attacks f7 and leads to sharp gambit play after ...d5; 4.d3 leads to the slow modern Italian.', castling: 'Both castle kingside.' },
      'Giuoco Piano': { idea: 'The "quiet game": both bishops on c4/c5. White prepares d4 with c3; Black keeps a strong point on e5 and develops naturally.', castling: 'Both castle kingside.' },
      'Giuoco Pianissimo': { idea: 'White plays d3 instead of an early d4, keeping the centre closed and manoeuvring (Nbd2-f1-g3, a4, h3). Long strategic battles.', castling: 'Both castle kingside.' },
      'Evans Gambit': { idea: 'White gives the b-pawn to deflect the c5 bishop and win time for c3 and d4, building a big centre and attacking f7.', castling: 'Both castle kingside; White attacks fast.' },
      'Classical Variation': { idea: 'Black develops with ...Bc5 and ...Nf6. White plays c3 and d4 to open the centre or the slow d3 plan.', castling: 'Both castle kingside.' },
    },
  },
  "Queen's Gambit Declined": {
    idea: 'Black keeps the pawn on d5 with ...e6, building a solid centre. The main problem is the light-squared bishop on c8; Black frees the game with ...c5 or ...dxc4 followed by ...c5 or ...e5.',
    castling: 'Both sides usually castle kingside.',
    variations: {
      'Orthodox Defense': { idea: 'Black develops with ...Nf6, ...Be7, ...O-O and ...Nbd7, then frees the position with ...dxc4 and ...e5 or ...c5.', castling: 'Both castle kingside.' },
      'Exchange Variation': { idea: 'After cxd5 exd5 the c8 bishop is freed but White gets a clear plan: the minority attack b4-b5 to create a weak c6 pawn. White may also castle long and push the kingside pawns.', castling: 'White: kingside (minority attack) or queenside (central/kingside push). Black: kingside.' },
      'Semi-Tarrasch Defense': { idea: 'Black plays ...c5 and recaptures on d5 with the knight, avoiding an isolated pawn. White often gets a mobile centre with e4.', castling: 'Both castle kingside.' },
      'Tartakower Defense': { idea: 'Black plays ...h6 and ...b6, putting the bishop on b7. Very solid; Black accepts hanging pawns on c5/d5 in many lines.', castling: 'Both castle kingside.' },
      'Ragozin Defense': { idea: 'Black combines ...d5 with ...Bb4 (a Nimzo-Indian idea), getting active pieces at the cost of some pawn weaknesses.', castling: 'Both castle kingside.' },
      'Albin Countergambit': { idea: 'Black gives a pawn with ...e5 and pushes ...d4, cramping White. Sharp; watch out for the Lasker Trap.', castling: 'Black often castles queenside.' },
      'Chigorin Defense': { idea: 'Black plays ...Nc6, giving up the centre for piece activity and the plan ...Bg4 against d4.', castling: 'Black often castles queenside.' },
    },
  },
  "Queen's Gambit Accepted": {
    idea: 'Black takes the c4 pawn, not to keep it but to free the position. White regains it (often with e3 and Bxc4) and gets a strong centre; Black plays ...c5 and ...e6 to hit back at d4.',
    castling: 'Both sides castle kingside.',
    variations: {},
  },
  'Slav Defense': {
    idea: 'Black supports d5 with ...c6, keeping the c8 bishop free to come out to f5 or g4 before ...e6. Solid and flexible; Black often takes on c4 and plays ...b5 or ...Bf5.',
    castling: 'Both sides castle kingside.',
    variations: {
      'Czech Variation': { idea: 'After ...dxc4 and ...Bf5 Black develops actively; White regains the pawn with a4 and e3 and plays for e4.', castling: 'Both castle kingside.' },
      'Exchange Variation': { idea: 'After cxd5 cxd5 the position is symmetrical and quiet. The side that controls the open c-file is better.', castling: 'Both castle kingside.' },
      'Chebanenko Variation': { idea: 'With ...a6 Black prepares ...b5 to take space on the queenside, staying flexible with the bishop.', castling: 'Both castle kingside.' },
    },
  },
  'Semi-Slav Defense': {
    idea: 'Black plays both ...c6 and ...e6: a rock-solid centre. Black often takes on c4 and plays ...b5, ...Bb7, ...a6 and ...c5 (Meran), or keeps the tension. Sharp lines like the Botvinnik and Moscow arise after Bg5.',
    castling: 'White: kingside or queenside in sharp lines. Black: often queenside in the Botvinnik, kingside otherwise.',
    variations: {},
  },
  "King's Indian Defense": {
    idea: 'Black lets White build a big centre (c4, d4, e4) and then attacks it with ...e5 or ...c5. In closed positions after d5, Black attacks on the kingside with ...f5-f4-g5; White attacks on the queenside with c5.',
    castling: 'Black: kingside. White: kingside in most lines, queenside in the Sämisch.',
    variations: {
      'Orthodox Variation': { idea: 'White plays Nf3, Be2 and O-O. After ...e5 and d5 the centre locks; Black storms with ...Ne8, ...f5, ...f4, ...g5 against White\'s king while White breaks with c5 on the queenside.', castling: 'Both castle kingside; it becomes a race on opposite wings.' },
      'Sämisch Variation': { idea: 'White plays f3 to support e4 and prepare Be3, Qd2 and often queenside castling with a kingside pawn storm. Black answers with ...c5 or ...e5 and sometimes a pawn sacrifice with ...b5.', castling: 'White: often queenside. Black: kingside.' },
      'Fianchetto Variation': { idea: 'White fianchettoes the king\'s bishop, making the game more positional. Black plays ...c6 and ...e5 or ...Nc6 with ...a6 and ...Rb8.', castling: 'Both castle kingside.' },
      'Four Pawns Attack': { idea: 'White plays c4, d4, e4 and f4 for a huge centre. Black must hit it immediately with ...c5 or ...e5, often leading to Benoni structures.', castling: 'Both castle kingside.' },
      'Averbakh Variation': { idea: 'White plays Be2 and Bg5, stopping ...e5 for a moment. Black plays ...c5 or ...h6 and ...e5.', castling: 'Both castle kingside.' },
    },
  },
  'Nimzo-Indian Defense': {
    idea: 'Black pins the c3 knight with ...Bb4, fighting for e4 with pieces. Black is often willing to give the bishop for the knight to double White\'s c-pawns. White gets the bishop pair; Black gets a better structure and control of e4.',
    castling: 'Both sides usually castle kingside.',
    variations: {
      'Classical Variation': { idea: 'With Qc2 White avoids doubled pawns and prepares a3 to win the bishop pair. Black plays ...d5 or ...c5 to strike quickly.', castling: 'Both castle kingside.' },
      'Rubinstein System': { idea: 'White plays e3 and develops calmly, often with Bd3 and Ne2. Black chooses ...c5, ...b6 or ...d5 set-ups.', castling: 'Both castle kingside.' },
      'Sämisch Variation': { idea: 'White plays a3 straight away, taking doubled pawns for the bishop pair and a big centre with f3 and e4. Black blockades and attacks the weak c4 pawn.', castling: 'Both castle kingside.' },
    },
  },
  "Queen's Indian Defense": {
    idea: 'Black fianchettoes the queen\'s bishop on b7 to control e4. A solid, positional opening: Black aims for ...d5 or ...c5 at the right moment.',
    castling: 'Both sides castle kingside.',
    variations: {},
  },
  'Grünfeld Defense': {
    idea: 'Black lets White build a big centre and then attacks it with pieces: ...d5 trades the c-pawn, the g7 bishop hits d4, and ...c5 and ...Nc6 add pressure. White tries to keep the centre and attack; Black tries to show it is a target.',
    castling: 'Both sides usually castle kingside.',
    variations: {
      'Exchange Variation': { idea: 'White builds pawns on c3, d4 and e4. Black attacks them with ...c5, ...Nc6, ...Bg4 and ...Qa5; White plays Be3, Rc1 and sometimes d5.', castling: 'Both castle kingside.' },
      'Russian Variation': { idea: 'White plays Qb3, attacking d5 and grabbing c4 with the queen. Black uses the tempo on the queen with ...Bg4, ...Na6 or ...a6 and ...b5.', castling: 'Both castle kingside.' },
    },
  },
  'English Opening': {
    idea: 'White plays 1.c4, fighting for d5 from the side. Often White fianchettoes the king\'s bishop (g3, Bg2) to pressure the long diagonal, and plays like a Sicilian with an extra tempo.',
    castling: 'Both sides usually castle kingside.',
    variations: {
      "King's English Variation": { idea: 'Black answers ...e5, a reversed Sicilian. White uses the extra move for queenside play (Rb1, b4-b5) while Black looks for central or kingside play.', castling: 'Both castle kingside.' },
      'Symmetrical Variation': { idea: 'Black copies with ...c5. Play is slow and positional, often with both bishops fianchettoed and a fight for d5 and the queenside.', castling: 'Both castle kingside.' },
      'Anglo-Indian Defense': { idea: 'Black answers 1...Nf6, keeping options for a King\'s Indian, Nimzo-Indian or ...e5 set-up.', castling: 'Both castle kingside.' },
    },
  },
  'Scandinavian Defense': {
    idea: 'Black hits e4 at once with 1...d5. After exd5 Qxd5 the queen comes out early and loses a tempo after Nc3, but Black gets a clear, solid set-up: ...Qa5 or ...Qd6, ...c6, ...Bf5 and ...e6, like a Caro-Kann.',
    castling: 'White: kingside or queenside (both are common). Black: usually kingside, sometimes queenside.',
    variations: {
      'Main Line': { idea: 'After ...Qa5 Black develops ...Nf6, ...c6 and ...Bf5. White uses the lead in development with d4, Nf3, Bc4 and Bd2.', castling: 'White: often queenside. Black: kingside.' },
      'Modern Variation': { idea: 'Black plays ...Nf6 and recaptures on d5 with the knight, avoiding early queen moves. White can keep the extra pawn for a while with c4 or Bb5+.', castling: 'Both castle kingside.' },
    },
  },
  'Alekhine Defense': {
    idea: 'Black provokes White\'s pawns forward with 1...Nf6. The knight gets chased, but the advanced pawns (e5, d4, c4, f4) can become targets. Black hits them with ...d6, ...Bg4 and ...c5.',
    castling: 'Both sides usually castle kingside.',
    variations: {},
  },
  'Pirc Defense': {
    idea: 'Black lets White take the centre with e4 and d4, fianchettoes the bishop and strikes back later with ...e5 or ...c5. Flexible but White has many attacking set-ups (Austrian Attack with f4, the 150 Attack with Be3 and Qd2).',
    castling: 'Black: kingside. White: kingside or queenside in the Be3/Qd2 attacks.',
    variations: {},
  },
  'Modern Defense': {
    idea: 'Black plays ...g6 and ...Bg7 before any knight move, giving White the centre and hitting it later with ...d6, ...c5 or ...e5. Very flexible and can transpose to the Pirc or King\'s Indian.',
    castling: 'Black: kingside, sometimes delayed. White: either side.',
    variations: {},
  },
  "Petrov's Defense": {
    idea: 'Black counterattacks e4 with 2...Nf6 instead of defending e5. Very solid and symmetrical; Black aims for equality and later activity. Beware: after 3.Nxe5, do not copy with 3...Nxe4? because of Qe2.',
    castling: 'Both castle kingside, though White sometimes castles queenside for a sharp game.',
    variations: {},
  },
  'Scotch Game': {
    idea: 'White opens the centre at once with 3.d4, freeing the pieces. Play is open and active; Black aims for quick development with ...Nf6, ...Bc5 or ...Bb4.',
    castling: 'Both castle kingside; White sometimes castles queenside.',
    variations: {},
  },
  'Four Knights Game': {
    idea: 'Both sides develop the knights first. Solid and symmetrical; the Spanish (Bb5) and Scotch (d4) versions are the main tries for White.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Vienna Game': {
    idea: 'White plays 2.Nc3, supporting an early f4 push. It mixes King\'s-Gambit-style attacks with quieter development.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  "King's Gambit Accepted": {
    idea: 'White gives the f-pawn to open the f-file and build a big centre with d4. Black can keep the pawn with ...g5 or give it back for development. Very sharp; f7 and the a2-g8 diagonal matter.',
    castling: 'White: kingside (often to use the f-file). Black: depends on the line; often kingside or the king stays in the centre.',
    variations: {},
  },
  "King's Gambit Declined": {
    idea: 'Black refuses the f-pawn, usually with ...Bc5 to stop White castling, or with ...d5 (Falkbeer) to strike back in the centre.',
    castling: 'Both usually castle kingside.',
    variations: {},
  },
  'Philidor Defense': {
    idea: 'Black defends e5 with ...d6, choosing a solid but slightly passive set-up (...Nf6, ...Nbd7, ...Be7). White has more space; Black aims for ...c6 and ...b5 or an ...exd4 and ...Re8 plan.',
    castling: 'Both castle kingside; White sometimes castles queenside and attacks.',
    variations: {},
  },
  'Dutch Defense': {
    idea: 'Black plays 1...f5 to control e4 and plan a kingside attack. The f5 pawn weakens Black\'s king a little, so Black must be careful about the e8-h5 diagonal.',
    castling: 'Both castle kingside.',
    variations: {
      'Leningrad Variation': { idea: 'Black fianchettoes (...g6, ...Bg7) and plays ...d6 and ...e5 or ...Qe8-f7. Dynamic, a King\'s Indian with ...f5 played.', castling: 'Both castle kingside.' },
      'Stonewall Variation': { idea: 'Black puts pawns on c6, d5, e6 and f5, grabbing e4 for a knight. The weak e5 square and the bad c8 bishop are the downsides.', castling: 'Both castle kingside.' },
      'Classical Variation': { idea: 'Black plays ...e6, ...Be7 and ...d6, aiming for ...e5 or a kingside attack with ...Qe8-h5.', castling: 'Both castle kingside.' },
    },
  },
  'Benoni Defense': {
    idea: 'Black plays ...c5 against d4, and after d5 creates an unbalanced structure with a queenside pawn majority. Black aims for ...b5 and pressure with the g7 bishop; White plays for e4-e5 in the centre.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Benko Gambit': {
    idea: 'Black gives a pawn with ...b5 to open the a- and b-files. Black\'s rooks and the g7 bishop put long-term pressure on White\'s queenside, often well into the endgame.',
    castling: 'Black: kingside. White: kingside, often after Kf1-g2 by hand.',
    variations: {},
  },
  'Catalan Opening': {
    idea: 'White combines d4 and c4 with a kingside fianchetto, so the g2 bishop presses on the long diagonal against b7 and the queenside. White often gives the c4 pawn temporarily for long-term pressure.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  "Queen's Pawn Game": {
    idea: 'White opens with 1.d4 and develops without an early c4. These are system openings: White chooses a set-up (London, Colle, Torre, Stonewall) and plays it against most Black defences.',
    castling: 'Both sides usually castle kingside.',
    variations: {
      'London System': { idea: 'White plays d4, Bf4, e3, Nf3, c3 and Bd3: a solid pyramid. Plans: Ne5 and a kingside attack, or a slow build-up. Black does well with ...c5 and ...Qb6 against b2.', castling: 'Both castle kingside.' },
      'Accelerated London System': { idea: 'White plays Bf4 on move 2, before Nf3, keeping options for Nc3 or e3. Same ideas as the London.', castling: 'Both castle kingside.' },
      'Colle System': { idea: 'White plays d4, Nf3, e3, Bd3 and c3, preparing e4 to open the centre and attack the castled king (Bxh7+ ideas).', castling: 'Both castle kingside.' },
      'Torre Attack': { idea: 'White pins the f6 knight with Bg5 and plays e3 and c3, aiming for e4.', castling: 'Both castle kingside.' },
      'Stonewall Attack': { idea: 'White puts pawns on c3, d4, e3 and f4, with Ne5 and a kingside attack (Qf3-h3, Rf3).', castling: 'Both castle kingside.' },
      'Chigorin Variation': { idea: 'Black plays ...Nc6 early, aiming for ...Bg4 and ...e5 to fight the d4 pawn.', castling: 'Black often castles queenside.' },
    },
  },
  'Zukertort Opening': {
    idea: 'White starts with 1.Nf3, staying flexible: it can become a Réti, English, Catalan, King\'s Indian Attack or a 1.d4 opening.',
    castling: 'Both sides usually castle kingside.',
    variations: {},
  },
  'Réti Opening': {
    idea: 'White plays Nf3, c4 and g3, attacking Black\'s centre from the sides rather than occupying it.',
    castling: 'Both sides castle kingside.',
    variations: {},
  },
  "King's Indian Attack": {
    idea: 'White plays Nf3, g3, Bg2, O-O, d3 and e4: a King\'s Indian with colours reversed. A common plan is e5 followed by a kingside attack with Nf1-h2-g4 and h4.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Nimzo-Larsen Attack': {
    idea: 'White plays 1.b3 and Bb2 to control e5 and the long diagonal, keeping the centre flexible.',
    castling: 'Both castle kingside, though White can castle long.',
    variations: {},
  },
  'Bird Opening': {
    idea: 'White plays 1.f4 to control e5, a reversed Dutch. Often White plays Nf3, e3, b3 and Bb2 and attacks on the kingside.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Trompowsky Attack': {
    idea: 'White plays 2.Bg5 against ...Nf6, threatening to double Black\'s pawns. It leads to fresh, unbalanced positions away from main-line theory.',
    castling: 'Both usually kingside; White sometimes queenside.',
    variations: {},
  },
  'Bishop\'s Opening': {
    idea: 'White plays 2.Bc4 straight away, aiming at f7 and keeping the option of f4. It often transposes to the Italian or Vienna.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Rapport-Jobava System': {
    idea: 'White plays d4, Nc3 and Bf4, an aggressive London. The c3 knight can jump to b5 to hit c7, and White can castle queenside and push the kingside pawns.',
    castling: 'White: often queenside. Black: kingside.',
    variations: {},
  },
  'Tarrasch Defense': {
    idea: 'Black plays ...c5 against the Queen\'s Gambit and accepts an isolated d5 pawn in return for free, active pieces.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Bogo-Indian Defense': {
    idea: 'Black plays ...Bb4+ against Nf3 lines, swapping the bishop or retreating it after Bd2. Solid and positional.',
    castling: 'Both castle kingside.',
    variations: {},
  },
  'Owen Defense': {
    idea: 'Black plays 1...b6 and ...Bb7 against e4, pressuring the centre from the side. White should simply build a strong centre.',
    castling: 'Both usually castle kingside.',
    variations: {},
  },
  'Nimzowitsch Defense': {
    idea: 'Black answers 1.e4 with 1...Nc6, inviting d4 and then hitting it with ...d5 or ...e5. Offbeat but playable.',
    castling: 'Varies; Black often castles queenside.',
    variations: {},
  },
  'Center Game': {
    idea: 'White opens the centre at once with 2.d4 exd4 3.Qxd4. The queen comes out early and gets hit by ...Nc6; White often castles queenside.',
    castling: 'White: queenside. Black: kingside.',
    variations: {},
  },
}

// Find the notes for an opening name like "Sicilian Defense: Najdorf Variation, English Attack".
export function ideasFor(name) {
  const family = name.split(':')[0].trim()
  const variation = name.split(':')[1]?.split(',')[0].trim()
  const f = OPENING_IDEAS[family]
  if (!f) return null
  return { family, variation, familyNote: f, variationNote: variation ? f.variations?.[variation] : null }
}
