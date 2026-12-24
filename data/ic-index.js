/* Iron Coffins index and sections. Titles and page numbers only. Page numbers are the printed numbers in Iron Coffins. */
(function () {
  const IC = (term, pages) => ({ term, pages: [].concat(pages).map(String), book: 'IC' });
  AP.bookIndex = AP.bookIndex.concat([
    IC('Additional Tank Traits', '6–9'), IC('Balaclavering', '17'), IC('Banzai!', '48'), IC('Boulder Fields', '15'), IC('Buttoned', '6'),
    IC('Camouflage', '5'), IC('Dense Jungle', '19'), IC('Dense Terrain', '4'), IC('Desert Fighter', '48'), IC('Dismounted Tank Crews', '10'),
    IC('Dug In Tanks', '11'), IC('Early War Assets and Events', '49–56'), IC('Fighting in the Desert', '14–17'), IC('Fighting in the Pacific', '18–21'),
    IC('Historical Battles', '22–42'), IC('Huge', '6'), IC('Hull Gun', '7'), IC('Immobile', '7'), IC('Jungle Weather', '20'),
    IC('New Ace Skills', '48'), IC('On Campaign Additions', '43'), IC('One-man Turret', '8'), IC('Optional Tank Rules', '10–11'), IC('Pantherturm', ['11', '37']),
    IC('Quagmire', '19'), IC('Sand Dunes', '15'), IC('Snow', '12'), IC('Snow Blindness', '12'), IC('Soft Sand', '15'), IC('Softskin', ['8', '9']),
    IC('Special Ammunition before 1943', '6'), IC('Steadfast Defence', '20'), IC('Tank Ace Data', '48'), IC('Tank Aces', '44–47'),
    IC('Tank Data Charts', '57–63'), IC('Terrain Options', '4–5'), IC('This Way Chaps!', '5'), IC('Twin Mount', '9'), IC('Unreliable', '11'),
    IC('Wadis', '15'), IC('Weapon Data Charts', '64–65'), IC('Winter Conditions', '12–13'),
    IC('Table: British tanks', '57'), IC('Table: German tanks', '58'), IC('Table: US tanks', '59'), IC('Table: Soviet tanks', '59'), IC('Table: Italian tanks', '60'),
    IC('Table: Japanese tanks', '60'), IC('Table: Polish tanks', '61'), IC('Table: Finnish tanks', '61'), IC('Table: Hungarian tanks', '61'),
    IC('Table: French tanks', '62'), IC('Table: Belgian tanks', '62'), IC('Table: Late war and post war tanks', '63')
  ]);
  const S = (name, from, to) => ({ name, from, to, book: 'IC' });
  AP.sections = AP.sections.concat([
    S('Introduction', 2, 3), S('Terrain options', 4, 5), S('Additional tank traits', 6, 9), S('Optional tank rules', 10, 11), S('Winter conditions', 12, 13),
    S('Fighting in the desert', 14, 17), S('Fighting in the Pacific', 18, 21), S('Historical battles', 22, 42), S('On campaign additions', 43, 43), S('Tank aces', 44, 48),
    S('Early war assets and events', 49, 56), S('Tank data charts', 57, 63), S('Weapon data charts', 64, 65)
  ]);
  /* Historical battles, from the contents page. The note is general history, not book text. */
  AP.icBattles = [
    ['Khalkin-Gol', 22, 'Soviet and Japanese forces, 1939'],
    ['The Polish Campaign', 24, 'Poland, 1939'], ['Pociecha', 25, ''],
    ['The Blitzkrieg in the West', 26, 'France and the Low Countries, 1940'], ['Arras', 26, 'British counter-attack, May 1940'],
    ['Barbarossa', 28, 'Eastern Front, 1941'], ['Raseiniai', 29, 'Lithuania, June 1941'],
    ['Bardia', 30, 'Libya, 1941'], ['Mechili', 32, 'Libya, 1941'], ['The Libyan Desert', 33, ''],
    ['The Orion-Bagac Line', 34, 'Philippines, 1942'], ['The Shuri Line', 35, 'Okinawa, 1945'],
    ['Stalingrad', 36, 'Eastern Front, 1942 to 1943'], ['The Siegfried Line', 37, 'Western Front, 1944'], ['Götterdämmerung', 38, ''], ['Desperate Measures', 39, ''],
    ['Tank Battles in the Korean War', 40, 'Korea, 1950'], ['No-Name Ridge', 40, 'Korea, 1950'],
    ['Operation Sealion', 42, 'What if: German invasion of Britain, 1940'], ['Operation Unthinkable', 42, 'What if: Allies against the Soviet Union, 1945']
  ];
})();
