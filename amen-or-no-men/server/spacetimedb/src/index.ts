import { schema, table, t, SenderError } from 'spacetimedb/server';

// ─── Tables ───────────────────────────────────────────────────────────────────

const spacetimedb = schema({
  // All question cards — seeded once in init, editable from the dashboard
  card: table(
    { public: true },
    {
      id: t.u32().primaryKey(),
      question: t.string(),
      context: t.string(), // empty string = no context
    }
  ),

  // One room per game session
  room: table(
    { public: true },
    {
      code: t.string().primaryKey(),
      host_identity: t.identity(),
      // 'waiting' | 'playing' | 'ended'
      status: t.string(),
      current_card_index: t.u32(),
    }
  ),

  // One entry per connected player
  player: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      name: t.string(),
      room_code: t.string(),
      is_host: t.bool(),
    }
  ),

  // One vote per player. Identity is the PK — overwritten each new card.
  // card_index stored so client can ignore stale votes from a previous card.
  vote: table(
    { public: true },
    {
      player_identity: t.identity().primaryKey(),
      room_code: t.string(),
      card_index: t.u32(),
      is_amen: t.bool(), // true = Amen, false = No Men
    }
  ),
});

export default spacetimedb;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateCode(): string {
  // Skip I and O to avoid confusion with 1 and 0
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

const SEED_CARDS = [
  { question: 'Can a Christian listen to secular music?', context: 'Think about the lyrics and their effect on your heart.' },
  { question: 'Is it okay for a Christian to get tattoos?', context: 'Your body is a temple (1 Cor 6:19).' },
  { question: 'Can Christians drink alcohol in moderation?', context: 'Jesus turned water into wine…' },
  { question: 'Should Christians celebrate Halloween?', context: 'Harmless fun or a spiritual door?' },
  { question: 'Is it a sin to miss church for vacation?', context: 'Do not neglect meeting together (Heb 10:25).' },
  { question: 'Can a Christian date a non-Christian?', context: 'Do not be unequally yoked (2 Cor 6:14).' },
  { question: 'Is it okay for Christians to watch horror movies?', context: 'Think on whatever is pure… (Phil 4:8).' },
  { question: 'Should Christians vote in elections?', context: "Render to Caesar what is Caesar's (Matt 22:21)." },
  { question: 'Is it a sin to be wealthy?', context: 'The love of money is the root of all evil (1 Tim 6:10).' },
  { question: 'Can Christians go to clubs or parties?', context: 'Bad company corrupts good character (1 Cor 15:33).' },
  { question: 'Is dancing sinful for a Christian?', context: 'David danced before the Lord (2 Sam 6:14).' },
  { question: 'Should Christians delete social media?', context: 'Time thief or mission field?' },
  { question: 'Is it a sin to work on Sundays?', context: 'Remember the Sabbath and keep it holy (Exod 20:8).' },
  { question: 'Can a Christian be angry?', context: 'Be angry and do not sin (Eph 4:26).' },
  { question: 'Is it okay for Christians to celebrate birthdays?', context: 'The Bible only mentions birthday feasts of pagans…' },
  { question: 'Should Christians give exactly 10% tithe?', context: 'Give cheerfully, not under compulsion (2 Cor 9:7).' },
  { question: 'Can Christians play violent video games?', context: "Whatever you do, do it for God's glory (1 Cor 10:31)." },
  { question: 'Is it okay for a Christian to swear oaths in court?', context: 'Let your yes be yes and no be no (Matt 5:37).' },
  { question: 'Can Christians eat whatever food they want?', context: 'All foods are clean (Mark 7:19)… or are they?' },
  { question: 'Is it sinful for a Christian woman to wear makeup?', context: 'Let your beauty be inner beauty (1 Pet 3:3-4).' },
  { question: 'Should a Christian forgive someone who never apologized?', context: 'Forgive as the Lord forgave you (Col 3:13).' },
  { question: 'Can Christians see a therapist instead of praying?', context: 'God heals — but does He use doctors and therapists?' },
  { question: 'Is it okay to pray for material blessings?', context: 'Seek first His kingdom (Matt 6:33).' },
  { question: 'Should Christians celebrate Christmas with a tree and gifts?', context: 'Pagan origins or redeemed tradition?' },
  { question: 'Can a Christian be friends with an openly sinful person?', context: 'Jesus ate with sinners — but is that an excuse?' },
];

export const init = spacetimedb.init(ctx => {
  // Only seed if no cards exist yet (safe to re-publish without duplicating)
  const existing = [...ctx.db.card.iter()];
  if (existing.length > 0) return;

  SEED_CARDS.forEach(({ question, context }, index) => {
    ctx.db.card.insert({ id: index, question, context });
  });
});

export const onConnect = spacetimedb.clientConnected(_ctx => {});

export const onDisconnect = spacetimedb.clientDisconnected(ctx => {
  const player = ctx.db.player.identity.find(ctx.sender);
  if (player) {
    const room = ctx.db.room.code.find(player.room_code);
    if (room && room.host_identity.toHexString() === ctx.sender.toHexString()) {
      ctx.db.room.code.update({ ...room, status: 'ended' });
    }
    ctx.db.player.identity.delete(ctx.sender);
  }
  const vote = ctx.db.vote.player_identity.find(ctx.sender);
  if (vote) {
    ctx.db.vote.player_identity.delete(ctx.sender);
  }
});

// ─── Reducers ─────────────────────────────────────────────────────────────────
// NOTE: The exported const name IS the reducer name called from the client.

// Host creates a new room and joins as the first player
export const create_room = spacetimedb.reducer(
  { name: t.string() },
  (ctx, { name }) => {
    const trimmed = name.trim();
    if (!trimmed) throw new SenderError('Name cannot be empty.');

    // Clean up any previous session for this identity
    const existing = ctx.db.player.identity.find(ctx.sender);
    if (existing) ctx.db.player.identity.delete(ctx.sender);
    const existingVote = ctx.db.vote.player_identity.find(ctx.sender);
    if (existingVote) ctx.db.vote.player_identity.delete(ctx.sender);

    let code = generateCode();
    while (ctx.db.room.code.find(code)) {
      code = generateCode();
    }

    ctx.db.room.insert({
      code,
      host_identity: ctx.sender,
      status: 'waiting',
      current_card_index: 0,
    });

    ctx.db.player.insert({
      identity: ctx.sender,
      name: trimmed,
      room_code: code,
      is_host: true,
    });
  }
);

// Player joins an existing room by 4-letter code
export const join_room = spacetimedb.reducer(
  { room_code: t.string(), name: t.string() },
  (ctx, { room_code, name }) => {
    const trimmed = name.trim();
    if (!trimmed) throw new SenderError('Name cannot be empty.');

    const code = room_code.toUpperCase().trim();
    const room = ctx.db.room.code.find(code);
    if (!room) throw new SenderError('Room not found. Check the code and try again.');
    if (room.status !== 'waiting') throw new SenderError('This game has already started.');

    // Clean up any previous session for this identity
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

// Host starts the game
export const start_game = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('You are not in a room.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Room not found.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Only the host can start the game.');
    if (room.status !== 'waiting') throw new SenderError('Game already started.');

    ctx.db.room.code.update({ ...room, status: 'playing', current_card_index: 0 });
  }
);

// Player submits their Amen / No Men vote for the current card
export const submit_vote = spacetimedb.reducer(
  { is_amen: t.bool() },
  (ctx, { is_amen }) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('You are not in a room.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Room not found.');
    if (room.status !== 'playing') throw new SenderError('Game is not in progress.');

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

// Host advances to the next card (auto-ends if no more cards)
// Votes are not deleted — the client filters by card_index === current_card_index
export const next_card = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('You are not in a room.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Room not found.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Only the host can advance cards.');

    const totalCards = [...ctx.db.card.iter()].length;
    const nextIndex = room.current_card_index + 1;

    if (nextIndex >= totalCards) {
      // No more cards — end the game automatically
      ctx.db.room.code.update({ ...room, status: 'ended' });
    } else {
      ctx.db.room.code.update({ ...room, current_card_index: nextIndex });
    }
  }
);

// Host ends the game
export const end_game = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (!player) throw new SenderError('You are not in a room.');

    const room = ctx.db.room.code.find(player.room_code);
    if (!room) throw new SenderError('Room not found.');
    if (room.host_identity.toHexString() !== ctx.sender.toHexString())
      throw new SenderError('Only the host can end the game.');

    ctx.db.room.code.update({ ...room, status: 'ended' });
  }
);

// Player leaves the room voluntarily
export const leave_room = spacetimedb.reducer(
  {},
  (ctx, {}) => {
    const player = ctx.db.player.identity.find(ctx.sender);
    if (player) {
      const room = ctx.db.room.code.find(player.room_code);
      if (room && room.host_identity.toHexString() === ctx.sender.toHexString()) {
        ctx.db.room.code.update({ ...room, status: 'ended' });
      }
      ctx.db.player.identity.delete(ctx.sender);
    }
    const vote = ctx.db.vote.player_identity.find(ctx.sender);
    if (vote) ctx.db.vote.player_identity.delete(ctx.sender);
  }
);
