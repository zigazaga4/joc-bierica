import { schema, table, t, SenderError } from 'spacetimedb/server';

// ─── Tables ───────────────────────────────────────────────────────────────────

const spacetimedb = schema({
  card: table(
    { public: true },
    {
      id: t.u32().primaryKey(),
      question: t.string(),
      context: t.string(),
    }
  ),

  room: table(
    { public: true },
    {
      code: t.string().primaryKey(),
      host_identity: t.identity(),
      status: t.string(),            // 'waiting' | 'playing' | 'ended'
      current_card_index: t.u32(),  // index into card_order
      card_order: t.array(t.u32()), // shuffled card IDs for this room
      revealing: t.bool(),          // true while the vote reveal modal is open
    }
  ),

  player: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      name: t.string(),
      room_code: t.string(),
      is_host: t.bool(),
    }
  ),

  vote: table(
    { public: true },
    {
      player_identity: t.identity().primaryKey(),
      room_code: t.string(),
      card_index: t.u32(),
      is_amen: t.bool(),
    }
  ),
});

export default spacetimedb;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateCode(ctx: { random: () => number }): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(ctx.random() * chars.length)];
  }
  return code;
}

function shuffled(ids: number[], random: () => number): number[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

const SEED_CARDS = [
  // ─── Credință & Biserică ───────────────────────────────────────────────────
  { question: 'Este păcat să ratezi duminica la biserică pentru vacanță?', context: '' },
  { question: 'Este credința fără fapte cu adevărat moartă?', context: '' },
  { question: 'Este normal ca un creștin să se îndoiască de Dumnezeu?', context: '' },
  { question: 'Trebuie creștinii să dea exact 10% zeciuială?', context: '' },
  { question: 'Ar trebui un creștin să-l contrazică pe pastor dacă e greșit?', context: '' },
  { question: 'Ar trebui un creștin să-l corecteze public pe pastorul lui dacă predică ceva greșit?', context: '' },
  { question: 'Este acceptabil ca un pastor să conducă o mașină de lux?', context: '' },
  { question: 'Este păcat să adormi în timpul predicii?', context: '' },
  { question: 'Este păcat să muncești duminica?', context: '' },
  { question: 'Poate un creștin să fie atlet profesionist și să joace duminica?', context: '' },
  { question: 'Ar trebui creștinii să creadă că bolile se vindecă doar prin rugăciune, fără medicamente?', context: '' },
  { question: 'Este acceptabil să ceri sfat de la un psiholog în loc de un pastor?', context: '' },
  { question: 'Ar trebui creștinii să meargă la un psiholog sau e de ajuns rugăciunea?', context: '' },
  { question: 'Poate un creștin să creadă în evoluție și tot să se numească credincios?', context: '' },
  { question: 'Este acceptabil să te rogi pentru binecuvântări materiale?', context: '' },
  { question: 'Ar trebui creștinii să respecte Sabatul exact ca în Vechiul Testament?', context: '' },
  { question: 'Poate un creștin să schimbe denominația fără să fie considerat trădător?', context: '' },
  { question: 'Este acceptabil să te botezi de mai multe ori?', context: '' },
  { question: 'Ar trebui un creștin să meargă la biserică chiar dacă nu-i place pastorul?', context: '' },
  { question: 'Este păcat să te rogi în minte în loc de cu voce tare?', context: '' },

  // ─── Relații & Familie ─────────────────────────────────────────────────────
  { question: 'Poate un creștin să iubească o persoană necredincioasă?', context: '' },
  { question: 'Este păcat să ai o relație romantică înainte de căsătorie?', context: '' },
  { question: 'Poate un creștin să folosească aplicații de dating?', context: '' },
  { question: 'Poate un creștin să trăiască cu cineva înainte de căsătorie dacă sunt logodnici?', context: '' },
  { question: 'Poate un creștin să creadă că Dumnezeu are un singur om ales pentru tine în romantism?', context: '' },
  { question: 'Este acceptabil să ai o relație cu cineva care nu merge la biserică dar crede în Dumnezeu?', context: '' },
  { question: 'Este acceptabil să ai o relație cu cineva din altă denominație?', context: '' },
  { question: 'Ar trebui un creștin să ierte pe cineva care nu și-a cerut iertare?', context: '' },
  { question: 'Ar trebui un creștin să rupă o prietenie dacă acel prieten îl trage mereu spre păcat?', context: '' },
  { question: 'Este păcat să te cerți cu soțul/soția imediat după ce ați citit Biblia împreună?', context: '' },
  { question: 'Poate un creștin să fie prieten cu cineva care trăiește deschis în păcat?', context: '' },
  { question: 'Poate un creștin să se supere pe Dumnezeu?', context: '' },
  { question: 'Ar trebui un creștin să-și ceară scuze chiar dacă cealaltă persoană a greșit prima?', context: '' },
  { question: 'Poate un creștin să refuze să vorbească cu un membru al familiei care l-a rănit profund?', context: '' },
  { question: 'Este acceptabil pentru un cuplu creștin să meargă la terapeut de cuplu?', context: '' },

  // ─── Social Media & Tehnologie ─────────────────────────────────────────────
  { question: 'Ar trebui creștinii să șteargă rețelele de socializare?', context: '' },
  { question: 'Ar trebui creștinii să posteze versete biblice pe Instagram?', context: '' },
  { question: 'Este păcat să dai like la o poză sugestivă pe Instagram din greșeală?', context: '' },
  { question: 'Este acceptabil să trimiți un GIF cu Isus în loc de o rugăciune reală?', context: '' },
  { question: 'Ar trebui creștinii să posteze „Slavă Domnului" la fiecare realizare din viață pe Facebook?', context: '' },
  { question: 'Este păcat să nu deschizi Biblia timp de o săptămână dar să urmărești YouTube-uri creștine?', context: '' },
  { question: 'Poate un creștin să aibă un canal de TikTok unde face dans?', context: '' },
  { question: 'Este acceptabil să te compari cu alți creștini de pe social media?', context: '' },
  { question: 'Ar trebui un creștin să blocheze pe cineva care îi trimite mesaje toxice?', context: '' },
  { question: 'Este păcat să-ți faci cont fals pe rețele sociale ca să spionezi pe cineva?', context: '' },
  { question: 'Poate un creștin să devină influencer?', context: '' },

  // ─── Divertisment & Cultură ────────────────────────────────────────────────
  { question: 'Poate un creștin să asculte muzică laică?', context: '' },
  { question: 'Poate un creștin să citească Harry Potter?', context: '' },
  { question: 'Este acceptabil pentru un creștin să se uite la filme de groază?', context: '' },
  { question: 'Pot creștinii să joace jocuri video violente?', context: '' },
  { question: 'Pot creștinii să se uite la seriale cu scene romantice?', context: '' },
  { question: 'Poate un creștin să vadă un film cu nota 18+ dacă are mesaj moral profund?', context: '' },
  { question: 'Este dansul un păcat pentru un creștin?', context: '' },
  { question: 'Poate un creștin să cânte karaoke cu melodii laice?', context: '' },
  { question: 'Este păcat să asculți muzică de petrecere la propria ta nuntă?', context: '' },
  { question: 'Pot creștinii să meargă la cluburi sau petreceri?', context: '' },
  { question: 'Este acceptabil să mergi la un club de noapte pentru ziua de naștere a unui prieten?', context: '' },
  { question: 'Poate un creștin să citească romane de dragoste romantice?', context: '' },
  { question: 'Poate un creștin să scrie o carte de ficțiune cu personaje rele sau cu magie?', context: '' },
  { question: 'Ar trebui creștinii să boicoteze filmele Marvel pentru că promovează „zei falși"?', context: '' },
  { question: 'Ar trebui creștinii să meargă la un concert de muzică rock creștin?', context: '' },
  { question: 'Poate un creștin să asculte trap creștin?', context: '' },
  { question: 'Este acceptabil să te uiți la The Chosen în loc să citești Biblia?', context: '' },
  { question: 'Poate un creștin să meargă la un festival de muzică secular?', context: '' },
  { question: 'Este păcat să te uiți la meciuri de fotbal în loc să mergi la slujbă?', context: '' },

  // ─── Stil de Viață & Obiceiuri ─────────────────────────────────────────────
  { question: 'Este păcat pentru un creștin să se tatueze?', context: '' },
  { question: 'Pot creștinii să bea alcool cu moderație?', context: '' },
  { question: 'Poate un creștin să fumeze?', context: '' },
  { question: 'Este păcat pentru o femeie creștină să poarte machiaj?', context: '' },
  { question: 'Ar trebui creștinii să poarte haine modeste chiar și pe plajă?', context: '' },
  { question: 'Poate un creștin să meargă la yoga dacă se gândește la Dumnezeu în loc de mantre?', context: '' },
  { question: 'Poate un creștin să practice mindfulness secular?', context: '' },
  { question: 'Poate un creștin să meargă la un psihic sau ghicitoare „ca să vadă cum e"?', context: '' },
  { question: 'Poate un creștin să citească horoscop „doar pentru distracție"?', context: '' },
  { question: 'Poate un creștin să creadă în fantome sau spirite ale morților?', context: '' },
  { question: 'Este păcat să tragi un pui de somn duminica în loc să citești Biblia?', context: '' },
  { question: 'Este acceptabil să dai skip la rugăciunea de dimineață dacă ai întâlnire importantă?', context: '' },
  { question: 'Este păcat să visezi urât după ce te-ai rugat seara?', context: '' },
  { question: 'Poate un creștin să mediteze în stil budist „doar pentru relaxare"?', context: '' },
  { question: 'Este acceptabil ca un creștin să facă operații estetice?', context: '' },
  { question: 'Poate un creștin să poarte haine de firmă scumpe?', context: '' },
  { question: 'Este păcat să fii dependent de cafea?', context: '' },
  { question: 'Ar trebui un creștin să fie vegetarian din motive etice?', context: '' },

  // ─── Bani & Muncă ─────────────────────────────────────────────────────────
  { question: 'Este păcat să fii bogat ca creștin?', context: '' },
  { question: 'Ar trebui creștinii să cumpere bilet la loterie dacă promit că donează zeciuiala din câștig?', context: '' },
  { question: 'Este păcat să joci jocuri de noroc „de distracție" cu familia?', context: '' },
  { question: 'Poate un creștin să joace poker cu mize mici în familie?', context: '' },
  { question: 'Ar trebui un creștin să plătească pentru un serviciu prost făcut de un alt creștin?', context: '' },
  { question: 'Este acceptabil să dai bani unui cerșetor știind că probabil îi va folosi pentru alcool?', context: '' },
  { question: 'Poate un creștin să lucreze în industria modei?', context: '' },
  { question: 'Poate un creștin să devină celebru și să rămână evlavios?', context: '' },
  { question: 'Este acceptabil ca un creștin să negocieze agresiv la piață?', context: '' },
  { question: 'Poate un creștin să fie avocat și să apere pe cineva pe care îl știe vinovat?', context: '' },
  { question: 'Ar trebui un creștin să-și dea demisia dacă șeful îi cere să mintă?', context: '' },
  { question: 'Este acceptabil să câștigi bani din conținut creștin pe YouTube?', context: '' },
  { question: 'Poate un creștin să fie patron și să plătească salariul minim?', context: '' },

  // ─── Sărbători & Tradiții ──────────────────────────────────────────────────
  { question: 'Ar trebui creștinii să sărbătorească Halloween-ul?', context: '' },
  { question: 'Ar trebui creștinii să sărbătorească Crăciunul cu brazi și cadouri?', context: '' },
  { question: 'Este acceptabil ca un creștin să sărbătorească ziua de naștere?', context: '' },
  { question: 'Ar trebui un creștin să meargă la nunta unui prieten necredincios?', context: '' },
  { question: 'Poate un creștin să sărbătorească Valentine\'s Day?', context: '' },
  { question: 'Este păcat să numești un câine cu un nume biblic?', context: '' },
  { question: 'Ar trebui creștinii să țină Postul Mare chiar dacă nu sunt ortodocși?', context: '' },
  { question: 'Este acceptabil să faci pomul de Crăciun dacă nu crezi că are legătură cu păgânismul?', context: '' },

  // ─── Societate & Politică ──────────────────────────────────────────────────
  { question: 'Ar trebui creștinii să voteze la alegeri?', context: '' },
  { question: 'Este acceptabil să ai o opinie politică puternică ca creștin?', context: '' },
  { question: 'Ar trebui un creștin să se roage pentru un politician pe care îl urăște?', context: '' },
  { question: 'Poate un creștin să comande mâncare de la restaurant duminica, știind că ospătarul lucrează?', context: '' },
  { question: 'Poate un creștin să protesteze în stradă?', context: '' },
  { question: 'Ar trebui creștinii să boicoteze magazinele care promovează valori anti-biblice?', context: '' },
  { question: 'Este acceptabil ca un creștin să fie militar?', context: '' },
  { question: 'Poate un creștin să fie polițist și să folosească forța?', context: '' },
  { question: 'Ar trebui un creștin să raporteze un prieten care face ceva ilegal?', context: '' },

  // ─── Întrebări Spicy & Amuzante ────────────────────────────────────────────
  { question: 'Pot creștinii să mănânce orice mâncare doresc?', context: '' },
  { question: 'Poate un creștin să se bucure sincer că echipa adversară a pierdut meciul?', context: '' },
  { question: 'Poate un creștin să facă bancuri despre Biblie?', context: '' },
  { question: 'Este acceptabil să te bucuri în secret când un predicator plictisitor se îmbolnăvește?', context: '' },
  { question: 'Poate un creștin să renunțe la post dacă i-e foarte foame?', context: '' },
  { question: 'Este păcat să refuzi să cânți la cor când te roagă liderul de laudă?', context: '' },
  { question: 'Poate un creștin să bea cafea înainte de rugăciunea de dimineață?', context: '' },
  { question: 'Este acceptabil să te rogi în duș?', context: '' },
  { question: 'Poate un creștin să spună „Doamne ajută" înainte de un examen la care n-a învățat?', context: '' },
  { question: 'Este păcat să îți verifici telefonul în timpul rugăciunii?', context: '' },
  { question: 'Ar trebui un creștin să spună „Slavă Domnului" când găsește un loc de parcare?', context: '' },
  { question: 'Este acceptabil să te rogi pentru WiFi mai bun?', context: '' },
  { question: 'Poate un creștin să pună alarma la telefon în loc să se trezească singur prin credință?', context: '' },
  { question: 'Este păcat să fii gelos pe un alt creștin care pare mai binecuvântat?', context: '' },
  { question: 'Poate un creștin să aibă un câine în loc de copii?', context: '' },
  { question: 'Este acceptabil să mănânci în exces la o masă de Crăciun?', context: '' },
  { question: 'Poate un creștin să meargă la All You Can Eat fără să fie lacom?', context: '' },
  { question: 'Este păcat să faci foamea intentionat ca să economisești bani?', context: '' },
  { question: 'Ar trebui un creștin să dea bacșiș ospătarului dacă serviciul a fost groaznic?', context: '' },
  { question: 'Poate un creștin să spună „pe bune?" în loc de „jur"?', context: '' },
  { question: 'Este acceptabil să te rogi ca echipa ta favorită să câștige meciul?', context: '' },
  { question: 'Poate un creștin să se comporte diferit când nu-l vede nimeni din biserică?', context: '' },
  { question: 'Este păcat să dormi cu Biblia sub pernă în loc să o citești?', context: '' },
  { question: 'Poate un creștin să aibă un podcast unde discută subiecte controversate?', context: '' },
  { question: 'Este acceptabil să te plângi de viață dacă ești creștin?', context: '' },
  { question: 'Poate un creștin să spună „noroc" în loc de „Dumnezeu să te binecuvânteze"?', context: '' },
  { question: 'Este păcat să zici „O, Doamne!" când te surprinde ceva?', context: '' },
  { question: 'Poate un creștin să fie sarcastic?', context: '' },
  { question: 'Este acceptabil să glumești despre propria biserică?', context: '' },
  { question: 'Ar trebui un creștin să recunoască public dacă a greșit în fața întregii biserici?', context: '' },
  { question: 'Este păcat să judeci pe cineva după cum e îmbrăcat la biserică?', context: '' },
  { question: 'Poate un creștin să fie introvertit și să nu participe la activitățile de grup?', context: '' },
  { question: 'Este acceptabil să pleci de la biserică imediat după predică fără să socializezi?', context: '' },
  { question: 'Poate un creștin să folosească AI pentru a scrie rugăciuni?', context: '' },
  { question: 'Este păcat să asculți podcasturi creștine la viteză 2x?', context: '' },
];

export const init = spacetimedb.init(ctx => {
  const existing = [...ctx.db.card.iter()];
  if (existing.length > 0) return;

  SEED_CARDS.forEach(({ question, context }, index) => {
    ctx.db.card.insert({ id: index, question, context });
  });
});

// Call once after publishing to insert any new cards that don't exist yet
export const seed_more_cards = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const existingIds = new Set([...ctx.db.card.iter()].map(c => c.id));
    SEED_CARDS.forEach(({ question, context }, index) => {
      if (!existingIds.has(index)) {
        ctx.db.card.insert({ id: index, question, context });
      }
    });
  }
);

export const onConnect = spacetimedb.clientConnected(_ctx => {});

export const onDisconnect = spacetimedb.clientDisconnected(ctx => {
  const player = ctx.db.player.identity.find(ctx.sender);
  if (!player) return;

  const room = ctx.db.room.code.find(player.room_code);

  // Find other players still in the room
  const others = [...ctx.db.player.iter()].filter(
    p => p.room_code === player.room_code &&
         p.identity.toHexString() !== ctx.sender.toHexString()
  );

  if (others.length === 0) {
    // Last person left — end the room
    if (room) ctx.db.room.code.update({ ...room, status: 'ended' });
  } else if (player.is_host && room) {
    // Transfer host to the next player so the game continues
    const newHost = others[0];
    ctx.db.player.identity.update({ ...newHost, is_host: true });
    ctx.db.room.code.update({ ...room, host_identity: newHost.identity });
  }

  // Remove the disconnected player (they can rejoin via rejoin_room)
  ctx.db.player.identity.delete(ctx.sender);
  // Keep their vote — it still counts toward the results
});

// ─── Reducers ─────────────────────────────────────────────────────────────────

export const create_room = spacetimedb.reducer(
  { name: t.string() },
  (ctx, { name }) => {
    const trimmed = name.trim();
    if (!trimmed) throw new SenderError('Numele nu poate fi gol.');

    const existing = ctx.db.player.identity.find(ctx.sender);
    if (existing) ctx.db.player.identity.delete(ctx.sender);
    const existingVote = ctx.db.vote.player_identity.find(ctx.sender);
    if (existingVote) ctx.db.vote.player_identity.delete(ctx.sender);

    let code = generateCode(ctx);
    while (ctx.db.room.code.find(code)) {
      code = generateCode(ctx);
    }

    // Shuffle card IDs once per room so each game is unique
    const allCardIds = [...ctx.db.card.iter()].map(c => c.id);
    const cardOrder = shuffled(allCardIds, ctx.random);

    ctx.db.room.insert({
      code,
      host_identity: ctx.sender,
      status: 'waiting',
      current_card_index: 0,
      card_order: cardOrder,
      revealing: false,
    });

    ctx.db.player.insert({
      identity: ctx.sender,
      name: trimmed,
      room_code: code,
      is_host: true,
    });
  }
);

export const join_room = spacetimedb.reducer(
  { room_code: t.string(), name: t.string() },
  (ctx, { room_code, name }) => {
    const trimmed = name.trim();
    if (!trimmed) throw new SenderError('Numele nu poate fi gol.');

    const code = room_code.toUpperCase().trim();
    const room = ctx.db.room.code.find(code);
    if (!room) throw new SenderError('Camera nu a fost găsită. Verifică codul.');
    if (room.status !== 'waiting') throw new SenderError('Acest joc a început deja.');

    const existing = ctx.db.player.identity.find(ctx.sender);
    if (existing) ctx.db.player.identity.delete(ctx.sender);
    const existingVote = ctx.db.vote.player_identity.find(ctx.sender);
    if (existingVote) ctx.db.vote.player_identity.delete(ctx.sender);

    ctx.db.player.insert({
      identity: ctx.sender,
      name: trimmed,
      room_code: code,
      is_host: false,
    });
  }
);

export const start_game = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('Nu ești într-o cameră.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Camera nu a fost găsită.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Doar gazda poate porni jocul.');
    if (room.status !== 'waiting') throw new SenderError('Jocul a început deja.');

    ctx.db.room.code.update({ ...room, status: 'playing', current_card_index: 0, revealing: false });
  }
);

export const submit_vote = spacetimedb.reducer(
  { is_amen: t.bool() },
  (ctx, { is_amen }) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('Nu ești într-o cameră.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Camera nu a fost găsită.');
    if (room.status !== 'playing') throw new SenderError('Jocul nu este în desfășurare.');

    const existing = ctx.db.vote.player_identity.find(ctx.sender);
    if (existing) {
      ctx.db.vote.player_identity.update({
        ...existing,
        room_code: player.room_code,
        card_index: room.current_card_index,
        is_amen,
      });
    } else {
      ctx.db.vote.insert({
        player_identity: ctx.sender,
        room_code: player.room_code,
        card_index: room.current_card_index,
        is_amen,
      });
    }
  }
);

export const next_card = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('Nu ești într-o cameră.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Camera nu a fost găsită.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Doar gazda poate avansa la următoarea carte.');

    const nextIndex = room.current_card_index + 1;
    if (nextIndex >= room.card_order.length) {
      ctx.db.room.code.update({ ...room, status: 'ended', revealing: false });
    } else {
      ctx.db.room.code.update({ ...room, current_card_index: nextIndex, revealing: false });
    }
  }
);

export const reveal_votes = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('Nu ești într-o cameră.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Camera nu a fost găsită.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Doar gazda poate dezvălui voturile.');

    ctx.db.room.code.update({ ...room, revealing: true });
  }
);

export const end_game = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('Nu ești într-o cameră.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Camera nu a fost găsită.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Doar gazda poate încheia jocul.');

    ctx.db.room.code.update({ ...room, status: 'ended' });
  }
);

// Called automatically by the client when it reconnects and has a saved room code
export const rejoin_room = spacetimedb.reducer(
  { room_code: t.string(), name: t.string() },
  (ctx, { room_code, name }) => {
    const code = room_code.toUpperCase().trim();
    const room = ctx.db.room.code.find(code);
    if (!room || room.status === 'ended') throw new SenderError('Camera nu mai există.');

    // Clean up any stale row for this identity
    const existing = ctx.db.player.identity.find(ctx.sender);
    if (existing) ctx.db.player.identity.delete(ctx.sender);
    const existingVote = ctx.db.vote.player_identity.find(ctx.sender);
    if (existingVote) ctx.db.vote.player_identity.delete(ctx.sender);

    // Check if the room has no host (host disconnected before transfer could happen)
    const hasHost = [...ctx.db.player.iter()].some(
      p => p.room_code === code && p.is_host
    );

    ctx.db.player.insert({
      identity: ctx.sender,
      name: name.trim() || 'Jucător',
      room_code: code,
      is_host: !hasHost, // Become host if the room has none
    });
  }
);

export const leave_room = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (player) {
      const room = ctx.db.room.code.find(player.room_code);
      if (room && player.is_host) {
        // Transfer host to another connected player, or end the room
        const others = [...ctx.db.player.iter()].filter(
          p => p.room_code === player.room_code &&
               p.identity.toHexString() !== ctx.sender.toHexString()
        );
        if (others.length > 0) {
          ctx.db.player.identity.update({ ...others[0], is_host: true });
          ctx.db.room.code.update({ ...room, host_identity: others[0].identity });
        } else {
          ctx.db.room.code.update({ ...room, status: 'ended' });
        }
      }
      ctx.db.player.identity.delete(ctx.sender);
    }
    const vote = ctx.db.vote.player_identity.find(ctx.sender);
    if (vote) ctx.db.vote.player_identity.delete(ctx.sender);
  }
);
