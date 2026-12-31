#!/usr/bin/env node
/**
 * Compiles curated Riftbound: Origins cards & 12 competitive Champion Legend decks
 * from gitignored docs/sources/cards.json into src/data/cards.ts, src/data/tokens.ts,
 * and src/data/decks.ts, with original-wording rulesText (KB Rule 3 Mallet posture)
 * and exact printed stats audited by tools/audit-cards.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const SOURCE_PATH = path.resolve('docs/sources/cards.json');
if (!fs.existsSync(SOURCE_PATH)) {
  console.error('Missing docs/sources/cards.json (gitignored official snapshot).');
  process.exit(1);
}

const rawCards = JSON.parse(fs.readFileSync(SOURCE_PATH, 'utf8'));
const byCode = new Map();
for (const c of rawCards) {
  if (c.cardCode && !byCode.has(c.cardCode)) {
    byCode.set(c.cardCode, c);
  }
}

// Helper to verify every referenced cardCode exists in official source
function requireCard(code) {
  const c = byCode.get(code);
  if (!c) throw new Error(`Unknown cardCode in deck/pool: ${code}`);
  return c;
}

// 12 Competitive Origins Champion Legend Decks
// Every Main Deck has 39 cards in `cards` + 1 copy of `chosenChampionId` starting in Champion Zone = 40 Main Deck cards!
// Max 3 copies total per card name (including the 1 Chosen Champion), max 3 Signatures matching Legend tag, 12 Basic Runes, 3 distinct Battlefields.
const DECK_SPECS = [
  {
    id: 'kaisa-void-arcana',
    name: "Kai'Sa Void Arcana",
    tagline: 'Spell-powered burn, tempo Reactions, and lethal Icathian barrages',
    archetype: 'Spell Tempo',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Open — Guangzhou',
      placement: '1st Place — Champion',
      tier: 'gold',
      location: 'Guangzhou, China • Sep 2025',
      pilot: 'FoxSad',
    },
    legendId: 'ogn-247-298',
    chosenChampionId: 'ogn-039-298', // Kai'Sa, Survivor
    domains: ['Fury', 'Mind'],
    cards: {
      'ogn-039-298': 2, // +1 in Champion Zone = 3
      'ogn-112a-298': 2, // Kai'Sa, Evolutionary
      'ogn-248-298': 2, // Icathian Rain (Sig)
      'ogn-009-298': 3, // Hextech Ray
      'ogn-024-298': 3, // Void Seeker
      'ogn-029-298': 2, // Falling Star
      'ogn-005-298': 2, // Disintegrate
      'ogn-004-298': 2, // Cleave
      'ogn-095-298': 3, // Stupefy
      'ogn-093-298': 2, // Smoke Screen
      'ogn-104-298': 2, // Retreat
      'ogn-085-298': 2, // Falling Comet
      'ogn-114-298': 1, // Progress Day
      'ogn-103-298': 3, // Ravenbloom Student
      'ogn-084-298': 3, // Eager Apprentice
      'ogn-096-298': 2, // Watchful Sentry
      'ogn-087-298': 2, // Lecturing Yordle
      'ogn-032-298': 1, // Ravenborn Tome
    },
    runes: { 'ogn-007-298': 6, 'ogn-089a-298': 6 },
    battlefields: ['ogn-296-298', 'ogn-289-298', 'ogn-291-298'],
    showcaseIds: ['ogn-247-298', 'ogn-039-298', 'ogn-112a-298', 'ogn-248-298'],
  },
  {
    id: 'volibear-storm-titans',
    name: 'Volibear Storm Titans',
    tagline: 'Channel bonus Runes off Mighty bruisers and crush Battlefields with Freljord colossi',
    archetype: 'Mighty Ramp',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Volibear (47th / 1,100+)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Malakx',
    },
    legendId: 'ogn-249-298',
    chosenChampionId: 'ogn-041-298', // Volibear, Furious
    domains: ['Fury', 'Body'],
    cards: {
      'ogn-041-298': 1, // +1 in Champion Zone = 2
      'ogn-158a-298': 2, // Volibear, Imposing
      'ogn-250-298': 2, // Stormbringer (Sig)
      'ogn-134-298': 3, // Mobilize
      'ogn-138-298': 3, // Catalyst of Aeons
      'ogn-014-298': 2, // Sky Splitter
      'ogn-128-298': 3, // Challenge
      'ogn-129-298': 2, // Confront
      'ogn-154-298': 2, // Primal Strength
      'ogn-001-298': 3, // Blazing Scorcher
      'ogn-131-298': 3, // Dune Drake
      'ogn-137-298': 3, // Stormclaw Ursine
      'ogn-148-298': 2, // Anivia, Primal
      'ogn-034-298': 2, // Tryndamere, Barbarian
      'ogn-159-298': 2, // Warwick, Hunter
      'ogn-136-298': 2, // Pit Rookie
      'ogn-017-298': 2, // Iron Ballista
    },
    runes: { 'ogn-007-298': 6, 'ogn-126-298': 6 },
    battlefields: ['ogn-284-298', 'ogn-288-298', 'ogn-294-298'],
    showcaseIds: ['ogn-249-298', 'ogn-041-298', 'ogn-158a-298', 'ogn-250-298'],
  },
  {
    id: 'jinx-zaun-rush',
    name: 'Jinx Zaun Blitz',
    tagline: 'Empty your hand fast for bonus draws, discard-fuelled rockets, and relentless aggression',
    archetype: 'Discard Aggro',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Jinx (#1 Jinx)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Eric',
    },
    legendId: 'ogn-251-298',
    chosenChampionId: 'ogn-030-298', // Jinx, Demolitionist
    domains: ['Fury', 'Chaos'],
    cards: {
      'ogn-030-298': 2, // +1 in Champion Zone = 3
      'ogn-202a-298': 2, // Jinx, Rebel
      'ogn-252-298': 3, // Super Mega Death Rocket! (Sig)
      'ogn-003-298': 3, // Chemtech Enforcer
      'ogn-006-298': 3, // Flame Chompers
      'ogn-010-298': 3, // Legion Rearguard
      'ogn-019-298': 3, // Raging Soul
      'ogn-036-298': 2, // Vi, Destructive
      'ogn-185-298': 3, // Traveling Merchant
      'ogn-176-298': 2, // Sneaky Deckhand
      'ogn-178-298': 2, // Undercover Agent
      'ogn-008-298': 3, // Get Excited!
      'ogn-009-298': 2, // Hextech Ray
      'ogn-004-298': 2, // Cleave
      'ogn-169-298': 2, // Gust
      'ogn-182-298': 2, // Scrapheap
    },
    runes: { 'ogn-007-298': 7, 'ogn-166-298': 5 },
    battlefields: ['ogn-298-298', 'ogn-277-298', 'ogn-290-298'],
    showcaseIds: ['ogn-251-298', 'ogn-030-298', 'ogn-202a-298', 'ogn-252-298'],
  },
  {
    id: 'darius-noxian-legion',
    name: 'Darius Noxian Legion',
    tagline: 'Trigger multi-card Legion chains, flood the frontline, and execute with Noxian Guillotine',
    archetype: 'Legion Midrange',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Darius (Top 64)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Puyshpii',
    },
    legendId: 'ogn-253-298',
    chosenChampionId: 'ogn-027-298', // Darius, Trifarian
    domains: ['Fury', 'Order'],
    cards: {
      'ogn-027-298': 2, // +1 in Champion Zone = 3
      'ogn-243-298': 2, // Darius, Executioner
      'ogn-254-298': 3, // Noxian Guillotine (Sig)
      'ogn-010-298': 3, // Legion Rearguard
      'ogn-016-298': 3, // Dangerous Duo
      'ogn-012-298': 3, // Noxus Hopeful
      'ogn-015-298': 2, // Captain Farron
      'ogn-028-298': 2, // Draven, Showboat
      'ogn-217-298': 3, // Trifarian Gloryseeker
      'ogn-210-298': 3, // Daring Poro
      'ogn-222-298': 3, // Noxian Drummer
      'ogn-218-298': 2, // Vanguard Captain
      'ogn-021-298': 2, // Sun Disc
      'ogn-004-298': 2, // Cleave
      'ogn-206-298': 2, // Back to Back
      'ogn-229-298': 2, // Vengeance
    },
    runes: { 'ogn-007-298': 6, 'ogn-214-298': 6 },
    battlefields: ['ogn-294-298', 'ogn-290-298', 'ogn-286-298'],
    showcaseIds: ['ogn-253-298', 'ogn-027-298', 'ogn-243-298', 'ogn-254-298'],
  },
  {
    id: 'ahri-spirit-control',
    name: 'Ahri Spirit Control',
    tagline: 'Weaken every attacker, guard Battlefields with Hidden Fox-Fire, and score double Holds',
    archetype: 'Hold Control',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Open — Guangzhou',
      placement: 'Top 64 & Best-Of Ahri',
      tier: 'best-of',
      location: 'Guangzhou, China • Aug 2025',
      pilot: 'Kale',
    },
    legendId: 'ogn-255-298',
    chosenChampionId: 'ogn-119a-298', // Ahri, Inquisitive
    domains: ['Calm', 'Mind'],
    cards: {
      'ogn-119a-298': 2, // +1 in Champion Zone = 3
      'ogn-066a-298': 2, // Ahri, Alluring
      'ogn-256-298': 3, // Fox-Fire (Sig)
      'ogn-052-298': 3, // Stalwart Poro
      'ogn-054-298': 3, // Sunlit Guardian
      'ogn-055-298': 2, // Wielder of Water
      'ogn-073-298': 2, // Sona, Harmonious
      'ogn-097-298': 3, // Blastcone Fae
      'ogn-087-298': 3, // Lecturing Yordle
      'ogn-106-298': 2, // Sprite Mother
      'ogn-116-298': 2, // Thousand-Tailed Watcher
      'ogn-046-298': 2, // En Garde
      'ogn-058-298': 3, // Discipline
      'ogn-045-298': 2, // Defy
      'ogn-095-298': 2, // Stupefy
      'ogn-093-298': 2, // Smoke Screen
      'ogn-090-298': 1, // Orb of Regret
    },
    runes: { 'ogn-042-298': 6, 'ogn-089a-298': 6 },
    battlefields: ['ogn-280-298', 'ogn-292-298', 'ogn-279-298'],
    showcaseIds: ['ogn-255-298', 'ogn-119a-298', 'ogn-066a-298', 'ogn-256-298'],
  },
  {
    id: 'leesin-martial-focus',
    name: 'Lee Sin Martial Focus',
    tagline: 'Stack +1 Might Buffs, unlock Shielded Tanks, and ready brawlers mid-Showdown',
    archetype: 'Buff Tempo',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Lee Sin (Top 64)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'LMJeffJones',
    },
    legendId: 'ogn-257-298',
    chosenChampionId: 'ogn-078-298', // Lee Sin, Ascetic
    domains: ['Calm', 'Body'],
    cards: {
      'ogn-078-298': 2, // +1 in Champion Zone = 3
      'ogn-151-298': 2, // Lee Sin, Centered
      'ogn-258-298': 2, // Dragon's Rage (Sig)
      'ogn-052-298': 3, // Stalwart Poro
      'ogn-061-298': 2, // Poro Herder
      'ogn-065-298': 3, // Wizened Elder
      'ogn-074-298': 2, // Taric, Protector
      'ogn-139-298': 3, // Cithria of Cloudfield
      'ogn-136-298': 3, // Pit Rookie
      'ogn-141-298': 3, // Kinkou Monk
      'ogn-147-298': 2, // Wildclaw Shaman
      'ogn-155-298': 2, // Qiyana, Victorious
      'ogn-053-298': 2, // Stand United
      'ogn-057-298': 2, // Block
      'ogn-058-298': 2, // Discipline
      'ogn-146-298': 2, // Wallop
      'ogn-063-298': 2, // Spirit's Refuge
    },
    runes: { 'ogn-042-298': 6, 'ogn-126-298': 6 },
    battlefields: ['ogn-282-298', 'ogn-283-298', 'ogn-279-298'],
    showcaseIds: ['ogn-257-298', 'ogn-078-298', 'ogn-151-298', 'ogn-258-298'],
  },
  {
    id: 'yasuo-wind-tempest',
    name: 'Yasuo Wind Tempest',
    tagline: 'Weave across Battlefields with free movement, Ganking strikes, and tempo bounces',
    archetype: 'Mobility Tempo',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Yasuo (50th / 1,100+)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Ghael Winds',
    },
    legendId: 'ogn-259-298',
    chosenChampionId: 'ogn-205-298', // Yasuo, Windrider
    domains: ['Calm', 'Chaos'],
    cards: {
      'ogn-205-298': 2, // +1 in Champion Zone = 3
      'ogn-076-298': 2, // Yasuo, Remorseful
      'ogn-260-298': 3, // Last Breath (Sig)
      'ogn-055-298': 3, // Wielder of Water
      'ogn-044-298': 3, // Clockwork Keeper
      'ogn-052-298': 2, // Stalwart Poro
      'ogn-189-298': 2, // Kayn, Unleashed
      'ogn-199-298': 2, // Tideturner
      'ogn-185-298': 3, // Traveling Merchant
      'ogn-188-298': 2, // Zaunite Bouncer
      'ogn-191-298': 2, // Maddened Marauder
      'ogn-043-298': 2, // Charm
      'ogn-046-298': 2, // En Garde
      'ogn-058-298': 2, // Discipline
      'ogn-169-298': 2, // Gust
      'ogn-168-298': 2, // Fight or Flight
      'ogn-173-298': 3, // Ride the Wind
    },
    runes: { 'ogn-042-298': 6, 'ogn-166-298': 6 },
    battlefields: ['ogn-297-298', 'ogn-285-298', 'ogn-277-298'],
    showcaseIds: ['ogn-259-298', 'ogn-205-298', 'ogn-076-298', 'ogn-260-298'],
  },
  {
    id: 'leona-solari-dawn',
    name: 'Leona Solari Dawn',
    tagline: 'Stun enemy threats, fuel Radiant Dawn buffs, and lock Battlefields behind Tanks',
    archetype: 'Stun Lockdown',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Leona (#1 Leona)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Frodan',
    },
    legendId: 'ogn-261-298',
    chosenChampionId: 'ogn-238a-298', // Leona, Determined
    domains: ['Calm', 'Order'],
    cards: {
      'ogn-238a-298': 2, // +1 in Champion Zone = 3
      'ogn-079a-298': 2, // Leona, Zealot
      'ogn-262-298': 3, // Zenith Blade (Sig)
      'ogn-051-298': 3, // Solari Shieldbearer
      'ogn-054-298': 3, // Sunlit Guardian
      'ogn-074-298': 2, // Taric, Protector
      'ogn-059-298': 2, // Eclipse Herald
      'ogn-241-298': 3, // Shen, Kinkou
      'ogn-232-298': 2, // Fiora, Victorious
      'ogn-225-298': 3, // Solari Chief
      'ogn-223-298': 2, // Peak Guardian
      'ogn-050-298': 3, // Rune Prison
      'ogn-058-298': 2, // Discipline
      'ogn-220-298': 2, // Facebreaker
      'ogn-207-298': 2, // Call to Glory
      'ogn-072-298': 2, // Solari Shrine
      'ogn-077-298': 1, // Zhonya's Hourglass
    },
    runes: { 'ogn-042-298': 6, 'ogn-214-298': 6 },
    battlefields: ['ogn-279-298', 'ogn-283-298', 'ogn-276-298'],
    showcaseIds: ['ogn-261-298', 'ogn-238a-298', 'ogn-079a-298', 'ogn-262-298'],
  },
  {
    id: 'teemo-bandle-ambush',
    name: 'Teemo Bandle Ambush',
    tagline: 'Plant cheap Hidden traps at Battlefields, spring Yordle Reactions, and out-value foes',
    archetype: 'Hidden Ambush',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Teemo (36th / 1,100+)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Gorica',
    },
    legendId: 'ogn-263-298',
    chosenChampionId: 'ogn-197-298', // Teemo, Scout
    domains: ['Mind', 'Chaos'],
    cards: {
      'ogn-197-298': 2, // +1 in Champion Zone = 3
      'ogn-121-298': 2, // Teemo, Strategist
      'ogn-264-298': 3, // Guerilla Warfare (Sig)
      'ogn-097-298': 3, // Blastcone Fae
      'ogn-096-298': 3, // Watchful Sentry
      'ogn-100-298': 2, // Gemcraft Seer
      'ogn-106-298': 2, // Sprite Mother
      'ogn-171-298': 3, // Mystic Poro
      'ogn-199-298': 2, // Tideturner
      'ogn-167-298': 3, // Ember Monk
      'ogn-190-298': 2, // Kog'Maw, Caustic
      'ogn-092-298': 2, // Riptide Rex
      'ogn-094-298': 3, // Sprite Call
      'ogn-083-298': 2, // Consult the Past
      'ogn-168-298': 2, // Fight or Flight
      'ogn-183-298': 1, // Stacked Deck
      'ogn-101-298': 2, // Mushroom Pouch
    },
    runes: { 'ogn-089a-298': 6, 'ogn-166-298': 6 },
    battlefields: ['ogn-278-298', 'ogn-291-298', 'ogn-298-298'],
    showcaseIds: ['ogn-263-298', 'ogn-197-298', 'ogn-121-298', 'ogn-264-298'],
  },
  {
    id: 'viktor-arcane-swarm',
    name: 'Viktor Arcane Swarm',
    tagline: 'Deploy endless Recruit tokens, harvest Deathknell value, and swing with Grand Strategem',
    archetype: 'Token Swarm',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound City Challenge — Shanghai',
      placement: '1st Place — Champion',
      tier: 'gold',
      location: 'Shanghai, China • Nov 2025',
    },
    legendId: 'ogn-265-298',
    chosenChampionId: 'ogn-246-298', // Viktor, Leader
    domains: ['Mind', 'Order'],
    cards: {
      'ogn-246-298': 2, // +1 in Champion Zone = 3
      'ogn-117-298': 2, // Viktor, Innovator
      'ogn-266-298': 3, // Siphon Power (Sig)
      'ogn-096-298': 3, // Watchful Sentry
      'ogn-087-298': 2, // Lecturing Yordle
      'ogn-118-298': 2, // Wraith of Echoes
      'ogn-216-298': 3, // Soaring Scout
      'ogn-211-298': 3, // Faithful Manufactor
      'ogn-218-298': 3, // Vanguard Captain
      'ogn-239-298': 2, // Machine Evangel
      'ogn-236-298': 2, // Karthus, Eternal
      'ogn-208-298': 2, // Cruel Patron
      'ogn-209-298': 2, // Cull the Weak
      'ogn-213-298': 2, // Hidden Blade
      'ogn-206-298': 2, // Back to Back
      'ogn-233-298': 2, // Grand Strategem
      'ogn-212-298': 2, // Forge of the Future
    },
    runes: { 'ogn-089a-298': 5, 'ogn-214-298': 7 },
    battlefields: ['ogn-275-298', 'ogn-293-298', 'ogn-281-298'],
    showcaseIds: ['ogn-265-298', 'ogn-246-298', 'ogn-117-298', 'ogn-266-298'],
  },
  {
    id: 'missfortune-bilgewater-raid',
    name: 'Miss Fortune Bilgewater Raid',
    tagline: 'Deploy straight to open Battlefields, Gank across arenas, and unleash Bullet Time volleys',
    archetype: 'Ganking Raiders',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Top 64 & Best-Of Miss Fortune',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
    },
    legendId: 'ogn-267-298',
    chosenChampionId: 'ogn-162a-298', // Miss Fortune, Captain
    domains: ['Body', 'Chaos'],
    cards: {
      'ogn-162a-298': 2, // +1 in Champion Zone = 3
      'ogn-193-298': 2, // Miss Fortune, Buccaneer
      'ogn-268-298': 3, // Bullet Time (Sig)
      'ogn-130-298': 3, // Crackshot Corsair
      'ogn-132-298': 3, // First Mate
      'ogn-125-298': 2, // Bilgewater Bully
      'ogn-135-298': 3, // Pakaa Cub
      'ogn-159-298': 2, // Warwick, Hunter
      'ogn-175-298': 2, // Shipyard Skulker
      'ogn-176-298': 3, // Sneaky Deckhand
      'ogn-185-298': 2, // Traveling Merchant
      'ogn-191-298': 2, // Maddened Marauder
      'ogn-133-298': 2, // Flurry of Blades
      'ogn-127-298': 2, // Cannon Barrage
      'ogn-144-298': 2, // Spoils of War
      'ogn-173-298': 2, // Ride the Wind
      'ogn-143-298': 2, // Pirate's Haven
    },
    runes: { 'ogn-126-298': 6, 'ogn-166-298': 6 },
    battlefields: ['ogn-297-298', 'ogn-285-298', 'ogn-295-298'],
    showcaseIds: ['ogn-267-298', 'ogn-162a-298', 'ogn-193-298', 'ogn-268-298'],
  },
  {
    id: 'sett-arena-boss',
    name: 'Sett Arena Boss',
    tagline: 'Save buffed brawlers from death, smash with Showstopper, and dominate contested pits',
    archetype: 'Pit Bruisers',
    setCode: 'ogn',
    tournament: {
      event: 'Riftbound Regional Open — Hangzhou',
      placement: 'Top 64 & Best-Of Sett',
      tier: 'best-of',
      location: 'Hangzhou, China • Nov 2025',
    },
    legendId: 'ogn-269-298',
    chosenChampionId: 'ogn-164a-298', // Sett, Brawler
    domains: ['Body', 'Order'],
    cards: {
      'ogn-164a-298': 2, // +1 in Champion Zone = 3
      'ogn-240-298': 2, // Sett, Kingpin
      'ogn-270-298': 3, // Showstopper (Sig)
      'ogn-139-298': 3, // Cithria of Cloudfield
      'ogn-136-298': 3, // Pit Rookie
      'ogn-141-298': 3, // Kinkou Monk
      'ogn-147-298': 2, // Wildclaw Shaman
      'ogn-149-298': 2, // Carnivorous Snapvine
      'ogn-217-298': 3, // Trifarian Gloryseeker
      'ogn-232-298': 2, // Fiora, Victorious
      'ogn-223-298': 2, // Peak Guardian
      'ogn-241-298': 2, // Shen, Kinkou
      'ogn-128-298': 2, // Challenge
      'ogn-146-298': 2, // Wallop
      'ogn-207-298': 2, // Call to Glory
      'ogn-229-298': 2, // Vengeance
      'ogn-124-298': 1, // Arena Bar
      'ogn-228-298': 1, // Vanguard Helm
    },
    runes: { 'ogn-126-298': 6, 'ogn-214-298': 6 },
    battlefields: ['ogn-283-298', 'ogn-286-298', 'ogn-281-298'],
    showcaseIds: ['ogn-269-298', 'ogn-164a-298', 'ogn-240-298', 'ogn-270-298'],
  },
  // ==================== PROVING GROUNDS (OGS) — 4 CHAMPIONSHIP LEGENDS ====================
  {
    id: 'annie-dark-child',
    name: 'Annie Dark Child Tempo',
    tagline: 'Ready 2 Runes every end step to hold up Flash & burn tricks, then slam Tibbers to sweep Battlefields',
    archetype: 'Burn Tempo',
    setCode: 'ogs',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: '1st Place — Champion',
      tier: 'gold',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Dhawally',
    },
    legendId: 'ogs-017-024',
    chosenChampionId: 'ogs-010-024', // Annie, Stubborn
    domains: ['Fury', 'Chaos'],
    cards: {
      'ogs-010-024': 2, // +1 in Champion Zone = 3 Annie, Stubborn
      'ogs-001-024': 2, // Annie, Fiery (+1 Bonus Damage on spells/abilities)
      'ogs-018-024': 2, // Tibbers, Annie (Sig)
      'ogn-036-298': 2, // Vi, Destructive
      'ogn-039-298': 2, // Kai'Sa, Survivor
      'ogn-027-298': 2, // Darius, Trifarian
      'ogn-013-298': 3, // Pouty Poro
      'ogn-185-298': 3, // Traveling Merchant
      'ogn-176-298': 3, // Sneaky Deckhand
      'ogs-003-024': 3, // Incinerate
      'ogs-002-024': 2, // Firestorm
      'ogs-011-024': 3, // Flash
      'ogn-009-298': 3, // Hextech Ray
      'ogn-008-298': 2, // Get Excited!
      'ogn-169-298': 3, // Gust
      'ogn-168-298': 2, // Fight or Flight
    },
    runes: { 'ogn-007-298': 6, 'ogn-166-298': 6 },
    battlefields: ['ogn-296-298', 'ogn-298-298', 'ogn-285-298'],
    showcaseIds: ['ogs-017-024', 'ogs-010-024', 'ogs-001-024', 'ogs-018-024'],
  },
  {
    id: 'masteryi-wuju-ramp',
    name: 'Master Yi Wuju Ramp',
    tagline: 'Defend Battlefields solo with +2 Might Wuju protection, ramp past 8 Runes, and close with Honed Yi',
    archetype: 'Ramp Midrange',
    setCode: 'ogs',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: '2nd Place — Finalist',
      tier: 'silver',
      location: 'Houston, TX • Dec 2025',
      pilot: 'Blargh1111',
    },
    legendId: 'ogs-019-024',
    chosenChampionId: 'ogs-009-024', // Master Yi, Honed
    domains: ['Calm', 'Body'],
    cards: {
      'ogs-009-024': 2, // +1 in Champion Zone = 3 Master Yi, Honed
      'ogs-004-024': 2, // Master Yi, Meditative (8+ runes -> +4 Might)
      'ogs-020-024': 2, // Highlander, Yi (Sig)
      'ogs-005-024': 2, // Zephyr Sage
      'ogs-008-024': 2, // Gentlemen's Duel
      'ogn-134-298': 3, // Mobilize
      'ogn-138-298': 3, // Catalyst of Aeons
      'ogn-045-298': 3, // Defy
      'ogn-043-298': 3, // Charm
      'ogn-058-298': 3, // Discipline
      'ogn-050-298': 2, // Rune Prison
      'ogn-064-298': 2, // Wind Wall
      'ogn-077-298': 2, // Zhonya's Hourglass
      'ogn-055-298': 2, // Wielder of Water
      'ogn-137-298': 2, // Stormclaw Ursine
      'ogn-148-298': 2, // Anivia, Primal
      'ogn-158a-298': 2, // Volibear, Imposing
    },
    runes: { 'ogn-042-298': 6, 'ogn-126-298': 6 },
    battlefields: ['ogn-280-298', 'ogn-282-298', 'ogn-284-298'],
    showcaseIds: ['ogs-019-024', 'ogs-009-024', 'ogs-004-024', 'ogs-020-024'],
  },
  {
    id: 'lux-final-spark',
    name: 'Lux Final Spark Control',
    tagline: 'Ramp spells with Crownguard, chain 5+ cost haymakers for free card draw, and obliterate threats with Final Spark',
    archetype: 'Big-Spell Control',
    setCode: 'ogs',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Lux (#1 Lux)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'ryanempire',
    },
    legendId: 'ogs-021-024',
    chosenChampionId: 'ogs-014-024', // Lux, Crownguard
    domains: ['Mind', 'Order'],
    cards: {
      'ogs-014-024': 2, // +1 in Champion Zone = 3 Lux, Crownguard
      'ogs-006-024': 2, // Lux, Illuminated
      'ogs-022-024': 2, // Final Spark, Lux (Sig)
      'ogs-012-024': 3, // Blast of Power
      'ogs-015-024': 2, // Recruit the Vanguard
      'ogn-085-298': 3, // Falling Comet
      'ogn-105-298': 3, // Singularity
      'ogn-114-298': 2, // Progress Day
      'ogn-083-298': 2, // Consult the Past
      'ogn-209-298': 3, // Cull the Weak
      'ogn-213-298': 2, // Hidden Blade
      'ogn-211-298': 3, // Faithful Manufactor
      'ogn-216-298': 3, // Soaring Scout
      'ogn-096-298': 2, // Watchful Sentry
      'ogn-222-298': 2, // Noxian Drummer
      'ogn-239-298': 2, // Machine Evangel
      'ogn-234-298': 1, // Harnessed Dragon
    },
    runes: { 'ogn-089a-298': 6, 'ogn-214-298': 6 },
    battlefields: ['ogn-276-298', 'ogn-293-298', 'ogn-295-298'],
    showcaseIds: ['ogs-021-024', 'ogs-014-024', 'ogs-006-024', 'ogs-022-024'],
  },
  {
    id: 'garen-demacian-vanguard',
    name: 'Garen Demacian Vanguard',
    tagline: 'Flood Battlefields with 4+ Vanguard units to trigger Might of Demacia draws and cleave foes with Decisive Strike',
    archetype: 'Vanguard Swarm',
    setCode: 'ogs',
    tournament: {
      event: 'Riftbound Regional Qualifier — Houston',
      placement: 'Best-Of Garen (#1 Garen)',
      tier: 'best-of',
      location: 'Houston, TX • Dec 2025',
      pilot: 'RiftboundTee',
    },
    legendId: 'ogs-023-024',
    chosenChampionId: 'ogs-013-024', // Garen, Commander
    domains: ['Body', 'Order'],
    cards: {
      'ogs-013-024': 2, // +1 in Champion Zone = 3 Garen, Commander
      'ogs-007-024': 2, // Garen, Rugged
      'ogs-024-024': 3, // Decisive Strike, Garen (Sig)
      'ogs-015-024': 3, // Recruit the Vanguard
      'ogs-016-024': 2, // Vanguard Attendant
      'ogs-008-024': 2, // Gentlemen's Duel
      'ogn-134-298': 3, // Mobilize
      'ogn-128-298': 2, // Challenge
      'ogn-211-298': 3, // Faithful Manufactor
      'ogn-222-298': 3, // Noxian Drummer
      'ogn-216-298': 3, // Soaring Scout
      'ogn-218-298': 3, // Vanguard Captain
      'ogn-219-298': 2, // Vanguard Sergeant
      'ogn-206-298': 2, // Back to Back
      'ogn-213-298': 2, // Hidden Blade
      'ogn-234-298': 2, // Harnessed Dragon
    },
    runes: { 'ogn-126-298': 6, 'ogn-214-298': 6 },
    battlefields: ['ogn-276-298', 'ogn-284-298', 'ogn-288-298'],
    showcaseIds: ['ogs-023-024', 'ogs-013-024', 'ogs-007-024', 'ogs-024-024'],
  },
  // ==================== SPIRITFORGED (SFD) — 12 CHAMPIONSHIP LEGENDS ====================
  {
    id: 'draven-glorious-miracle',
    name: 'Draven Glorious Miracle',
    tagline: 'Win combats to chain free draws, flash Quick-Draw Spinning Axes, and cash in Gold for explosive tempo',
    archetype: 'Combat Miracle',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: '1st Place — Champion',
      tier: 'gold',
      location: 'Las Vegas, NV • Mar 2026',
      pilot: 'samdsherman',
    },
    legendId: 'sfd-185-221',
    chosenChampionId: 'sfd-020-221', // Draven, Vanquisher
    domains: ['Fury', 'Chaos'],
    cards: {
      'sfd-020-221': 2, // +1 Champ = 3 Draven, Vanquisher
      'sfd-148-221': 2, // Draven, Audacious
      'sfd-186-221': 3, // Spinning Axe (Sig Quick-Draw +3M)
      'sfd-022-221': 3, // Long Sword (Quick-Draw +2M)
      'sfd-124-221': 2, // Doran's Ring (+1M)
      'sfd-133-221': 2, // Boots of Swiftness (+2M)
      'sfd-008-221': 3, // Sentinel Adept (Weaponmaster)
      'sfd-130-221': 3, // Treasure Hunter (Move -> Gold)
      'sfd-003-221': 3, // Blood Rush (Repeat Assault 2)
      'ogn-013-298': 3, // Pouty Poro
      'ogn-185-298': 3, // Traveling Merchant
      'ogn-176-298': 2, // Sneaky Deckhand
      'ogn-009-298': 3, // Hextech Ray
      'ogn-169-298': 3, // Gust
      'ogn-168-298': 2, // Fight or Flight
    },
    runes: { 'ogn-007-298': 6, 'ogn-166-298': 6 },
    battlefields: ['sfd-220-221', 'sfd-217-221', 'ogn-285-298'],
    showcaseIds: ['sfd-185-221', 'sfd-020-221', 'sfd-148-221', 'sfd-186-221'],
  },
  {
    id: 'ezreal-prodigal-control',
    name: 'Ezreal Prodigal Control',
    tagline: 'Ping enemy threats twice per turn for free Prodigal draws, blink allies with Arcane Shift, and lock the late game',
    archetype: 'Spell Control',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Bologna',
      placement: '1st Place — Champion (15-0-1)',
      tier: 'gold',
      location: 'Bologna, Italy • Feb 2026',
      pilot: 'Alanzq',
    },
    legendId: 'sfd-199-221',
    chosenChampionId: 'sfd-149-221', // Ezreal, Prodigy
    domains: ['Mind', 'Chaos'],
    cards: {
      'sfd-149-221': 2, // +1 Champ = 3 Ezreal, Prodigy
      'sfd-082-221': 3, // Ezreal, Dashing
      'sfd-200-221': 3, // Arcane Shift (Sig)
      'sfd-069-221': 3, // Plundering Poro
      'sfd-130-221': 2, // Treasure Hunter
      'sfd-073-221': 2, // Experimental Hexplate
      'sfd-124-221': 2, // Doran's Ring
      'ogn-095-298': 3, // Stupefy
      'ogn-093-298': 3, // Smoke Screen
      'ogn-169-298': 3, // Gust
      'ogn-168-298': 2, // Fight or Flight
      'ogn-085-298': 2, // Falling Comet
      'ogn-104-298': 2, // Retreat
      'ogn-096-298': 3, // Watchful Sentry
      'ogn-087-298': 2, // Lecturing Yordle
      'ogn-092-298': 2, // Riptide Rex
    },
    runes: { 'ogn-089a-298': 6, 'ogn-166-298': 6 },
    battlefields: ['sfd-215-221', 'sfd-210-221', 'ogn-291-298'],
    showcaseIds: ['sfd-199-221', 'sfd-149-221', 'sfd-082-221', 'sfd-200-221'],
  },
  {
    id: 'irelia-blade-tempo',
    name: 'Irelia Blade Tempo',
    tagline: 'Target and ready Irelia repeatedly with Defiant Dance & combat tricks to cleave through enemy defenses',
    archetype: 'Protect the Queen',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Bologna',
      placement: 'Top 4 & Best-Of Irelia',
      tier: 'bronze',
      location: 'Bologna, Italy • Feb 2026',
      pilot: 'Krowz',
    },
    legendId: 'sfd-195-221',
    chosenChampionId: 'sfd-057-221', // Irelia, Fervent
    domains: ['Calm', 'Chaos'],
    cards: {
      'sfd-057-221': 2, // +1 Champ = 3 Irelia, Fervent
      'sfd-141-221': 3, // Irelia, Graceful
      'sfd-196-221': 3, // Defiant Dance (Sig)
      'sfd-033-221': 3, // Doran's Shield
      'sfd-056-221': 2, // Sterak's Gage (Quick-Draw +3M)
      'sfd-133-221': 2, // Boots of Swiftness
      'sfd-130-221': 2, // Treasure Hunter
      'ogn-058-298': 3, // Discipline
      'ogn-046-298': 3, // En Garde
      'ogn-045-298': 3, // Defy
      'ogn-043-298': 2, // Charm
      'ogn-169-298': 3, // Gust
      'ogn-173-298': 3, // Ride the Wind
      'ogn-052-298': 3, // Stalwart Poro
      'ogn-185-298': 2, // Traveling Merchant
    },
    runes: { 'ogn-042-298': 6, 'ogn-166-298': 6 },
    battlefields: ['sfd-210-221', 'sfd-217-221', 'ogn-297-298'],
    showcaseIds: ['sfd-195-221', 'sfd-057-221', 'sfd-141-221', 'sfd-196-221'],
  },
  {
    id: 'reksai-void-burrow',
    name: "Rek'Sai Void Burrow",
    tagline: 'Conquer fast to unearth top-deck threats with Void Burrower, Void Rush, and Swarm Queen',
    archetype: 'Top-Deck Tempo',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: "Top 16 & Best-Of Rek'Sai",
      tier: 'best-of',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-187-221',
    chosenChampionId: 'sfd-029-221', // Rek'Sai, Breacher
    domains: ['Fury', 'Order'],
    cards: {
      'sfd-029-221': 2, // +1 Champ = 3 Rek'Sai, Breacher
      'sfd-170-221': 3, // Rek'Sai, Swarm Queen
      'sfd-188-221': 3, // Void Rush (Sig)
      'sfd-022-221': 3, // Long Sword (Quick-Draw)
      'sfd-008-221': 3, // Sentinel Adept
      'sfd-155-221': 3, // Honest Broker
      'sfd-162-221': 3, // Blood Money
      'sfd-003-221': 2, // Blood Rush
      'ogn-010-298': 3, // Legion Rearguard
      'ogn-013-298': 3, // Pouty Poro
      'ogn-210-298': 3, // Daring Poro
      'ogn-222-298': 2, // Noxian Drummer
      'ogn-218-298': 2, // Vanguard Captain
      'ogn-009-298': 2, // Hextech Ray
      'ogn-213-298': 2, // Hidden Blade
    },
    runes: { 'ogn-007-298': 6, 'ogn-214-298': 6 },
    battlefields: ['sfd-210-221', 'sfd-220-221', 'ogn-294-298'],
    showcaseIds: ['sfd-187-221', 'sfd-029-221', 'sfd-170-221', 'sfd-188-221'],
  },
  {
    id: 'sivir-miracle-raiders',
    name: 'Sivir Miracle Raiders',
    tagline: 'Convert recycled Runes into Gold, unlock Ganking Mercenary Sivir, and double-swing with On the Hunt',
    archetype: 'Gold Miracle',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Bologna',
      placement: 'Top 16 & Best-Of Sivir',
      tier: 'best-of',
      location: 'Bologna, Italy • Feb 2026',
      pilot: 'Xtacio',
    },
    legendId: 'sfd-203-221',
    chosenChampionId: 'sfd-143-221', // Sivir, Mercenary
    domains: ['Body', 'Chaos'],
    cards: {
      'sfd-143-221': 2, // +1 Champ = 3 Sivir, Mercenary
      'sfd-120-221': 2, // Sivir, Ambitious
      'sfd-204-221': 3, // On the Hunt (Sig)
      'sfd-095-221': 3, // Doran's Blade
      'sfd-133-221': 2, // Boots of Swiftness
      'sfd-115-221': 2, // Trinity Force
      'sfd-099-221': 3, // Veteran Poro (Weaponmaster)
      'sfd-130-221': 3, // Treasure Hunter
      'sfd-097-221': 3, // Punch First (+5M!)
      'sfd-106-221': 2, // Show of Strength
      'ogn-134-298': 3, // Mobilize
      'ogn-128-298': 3, // Challenge
      'ogn-132-298': 2, // First Mate
      'ogn-185-298': 3, // Traveling Merchant
      'ogn-169-298': 3, // Gust
    },
    runes: { 'ogn-126-298': 6, 'ogn-166-298': 6 },
    battlefields: ['sfd-220-221', 'sfd-218-221', 'ogn-285-298'],
    showcaseIds: ['sfd-203-221', 'sfd-143-221', 'sfd-120-221', 'sfd-204-221'],
  },
  {
    id: 'azir-shuriman-forge',
    name: 'Azir Shuriman Forge',
    tagline: 'Forge cheap Equipment to summon Weaponmaster Sand Soldiers and overwhelm Battlefields with Arise!',
    archetype: 'Equipment Tokens',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: 'Top 32 & Best-Of Azir',
      tier: 'best-of',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-197-221',
    chosenChampionId: 'sfd-177-221', // Azir, Sovereign
    domains: ['Calm', 'Order'],
    cards: {
      'sfd-177-221': 2, // +1 Champ = 3 Azir, Sovereign
      'sfd-050-221': 2, // Azir, Ascendant
      'sfd-198-221': 3, // Arise! (Sig)
      'sfd-031-221': 3, // Desert's Call (Repeat Sand Soldier)
      'sfd-033-221': 3, // Doran's Shield
      'sfd-056-221': 3, // Sterak's Gage (Quick-Draw +3M)
      'sfd-155-221': 3, // Honest Broker
      'sfd-162-221': 2, // Blood Money
      'ogn-052-298': 3, // Stalwart Poro
      'ogn-210-298': 3, // Daring Poro
      'ogn-211-298': 3, // Faithful Manufactor
      'ogn-045-298': 3, // Defy
      'ogn-058-298': 2, // Discipline
      'ogn-206-298': 2, // Back to Back
      'ogn-213-298': 2, // Hidden Blade
    },
    runes: { 'ogn-042-298': 6, 'ogn-214-298': 6 },
    battlefields: ['sfd-208-221', 'sfd-213-221', 'ogn-293-298'],
    showcaseIds: ['sfd-197-221', 'sfd-177-221', 'sfd-050-221', 'sfd-198-221'],
  },
  {
    id: 'fiora-grand-duelist',
    name: 'Fiora Grand Duelist',
    tagline: 'Push units to 5+ Mighty with Equipment to ramp Runes, ready Worthy duelists, and counter spells with Riposte',
    archetype: 'Mighty Duelist',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: 'Top 8 & Best-Of Fiora',
      tier: 'bronze',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-205-221',
    chosenChampionId: 'sfd-180-221', // Fiora, Worthy
    domains: ['Body', 'Order'],
    cards: {
      'sfd-180-221': 2, // +1 Champ = 3 Fiora, Worthy
      'sfd-110-221': 3, // Fiora, Peerless (1v1 double Might!)
      'sfd-206-221': 3, // Riposte (Sig)
      'sfd-095-221': 3, // Doran's Blade
      'sfd-108-221': 3, // Warmog's Armor
      'sfd-115-221': 2, // Trinity Force
      'sfd-099-221': 3, // Veteran Poro
      'sfd-097-221': 3, // Punch First (+5M!)
      'sfd-106-221': 3, // Show of Strength
      'sfd-155-221': 2, // Honest Broker
      'ogn-128-298': 3, // Challenge
      'ogn-134-298': 2, // Mobilize
      'ogn-207-298': 3, // Call to Glory
      'ogn-213-298': 2, // Hidden Blade
      'ogn-232-298': 2, // Fiora, Victorious
    },
    runes: { 'ogn-126-298': 6, 'ogn-214-298': 6 },
    battlefields: ['sfd-218-221', 'sfd-213-221', 'ogn-283-298'],
    showcaseIds: ['sfd-205-221', 'sfd-180-221', 'sfd-110-221', 'sfd-206-221'],
  },
  {
    id: 'lucian-purifier-arms',
    name: 'Lucian Purifier Arms',
    tagline: 'Stack Assault-granting Equipment on Gunslinger & Merciless Lucian for blistering multi-conquer strikes',
    archetype: 'Equipment Aggro',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: 'Day 2 & Best-Of Lucian',
      tier: 'best-of',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-183-221',
    chosenChampionId: 'sfd-028-221', // Lucian, Gunslinger
    domains: ['Fury', 'Body'],
    cards: {
      'sfd-028-221': 2, // +1 Champ = 3 Lucian, Gunslinger
      'sfd-113-221': 3, // Lucian, Merciless (Weaponmaster + Conquer ready!)
      'sfd-184-221': 3, // Relentless Pursuit (Sig)
      'sfd-022-221': 3, // Long Sword (Quick-Draw +2M)
      'sfd-095-221': 3, // Doran's Blade (+2M)
      'sfd-108-221': 3, // Warmog's Armor
      'sfd-115-221': 2, // Trinity Force
      'sfd-008-221': 3, // Sentinel Adept (Weaponmaster)
      'sfd-099-221': 3, // Veteran Poro (Weaponmaster)
      'sfd-003-221': 3, // Blood Rush (Repeat Assault 2)
      'sfd-097-221': 2, // Punch First
      'ogn-013-298': 3, // Pouty Poro
      'ogn-128-298': 3, // Challenge
      'ogn-009-298': 3, // Hextech Ray
    },
    runes: { 'ogn-007-298': 6, 'ogn-126-298': 6 },
    battlefields: ['sfd-208-221', 'sfd-218-221', 'ogn-294-298'],
    showcaseIds: ['sfd-183-221', 'sfd-028-221', 'sfd-113-221', 'sfd-184-221'],
  },
  {
    id: 'jax-weaponmaster-arms',
    name: 'Jax Weaponmaster Arms',
    tagline: 'Hot-swap Equipment mid-turn with Grandmaster at Arms, flash gear via Unmatched Jax, and blank hits with Counter Strike',
    archetype: 'Weaponmaster Midrange',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: 'Best-Of Jax (#1 Jax)',
      tier: 'best-of',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-193-221',
    chosenChampionId: 'sfd-119-221', // Jax, Unrelenting
    domains: ['Calm', 'Body'],
    cards: {
      'sfd-119-221': 2, // +1 Champ = 3 Jax, Unrelenting
      'sfd-054-221': 3, // Jax, Unmatched (all Equipment gain Quick-Draw!)
      'sfd-194-221': 3, // Counter Strike (Sig)
      'sfd-033-221': 3, // Doran's Shield
      'sfd-056-221': 3, // Sterak's Gage
      'sfd-095-221': 3, // Doran's Blade
      'sfd-108-221': 3, // Warmog's Armor
      'sfd-115-221': 2, // Trinity Force
      'sfd-099-221': 3, // Veteran Poro
      'sfd-097-221': 2, // Punch First
      'sfd-106-221': 2, // Show of Strength
      'ogn-045-298': 3, // Defy
      'ogn-058-298': 3, // Discipline
      'ogn-128-298': 2, // Challenge
      'ogn-052-298': 2, // Stalwart Poro
    },
    runes: { 'ogn-042-298': 6, 'ogn-126-298': 6 },
    battlefields: ['sfd-208-221', 'sfd-213-221', 'ogn-282-298'],
    showcaseIds: ['sfd-193-221', 'sfd-119-221', 'sfd-054-221', 'sfd-194-221'],
  },
  {
    id: 'ornn-mountain-forge',
    name: 'Ornn Mountain Forge',
    tagline: 'Fuel mythic Unique masterwork relics with Fire Below the Mountain and scale Forge God Ornn into an unstoppable titan',
    archetype: 'Relic Ramp',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Bologna',
      placement: 'Best-Of Ornn (#1 Ornn)',
      tier: 'best-of',
      location: 'Bologna, Italy • Feb 2026',
    },
    legendId: 'sfd-189-221',
    chosenChampionId: 'sfd-058-221', // Ornn, Blacksmith
    domains: ['Calm', 'Mind'],
    cards: {
      'sfd-058-221': 2, // +1 Champ = 3 Ornn, Blacksmith
      'sfd-085-221': 3, // Ornn, Forge God (+1M per friendly gear!)
      'sfd-190-221': 1, // Forgefire Cape (Unique Sig)
      'sfd-191-221': 1, // Rabadon's Deathcrown (Unique Sig)
      'sfd-192-221': 1, // Shurelya's Requiem (Unique Sig)
      'sfd-033-221': 3, // Doran's Shield
      'sfd-056-221': 3, // Sterak's Gage
      'sfd-073-221': 3, // Experimental Hexplate
      'sfd-086-221': 3, // World Atlas
      'sfd-069-221': 3, // Plundering Poro
      'ogn-052-298': 3, // Stalwart Poro
      'ogn-096-298': 3, // Watchful Sentry
      'ogn-045-298': 3, // Defy
      'ogn-058-298': 3, // Discipline
      'ogn-095-298': 2, // Stupefy
      'ogn-085-298': 2, // Falling Comet
    },
    runes: { 'ogn-042-298': 6, 'ogn-089a-298': 6 },
    battlefields: ['sfd-213-221', 'sfd-208-221', 'ogn-280-298'],
    showcaseIds: ['sfd-189-221', 'sfd-058-221', 'sfd-085-221', 'sfd-190-221'],
  },
  {
    id: 'rumble-mech-swarm',
    name: 'Rumble Mech Swarm',
    tagline: 'Deploy Shielded & Assaulting Yordle Mechs, ready squads with Bubble Bot, and repeat Danger Zone for lethal swings',
    archetype: 'Mech Tribal',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Las Vegas',
      placement: 'Best-Of Rumble (#1 Rumble)',
      tier: 'best-of',
      location: 'Las Vegas, NV • Mar 2026',
    },
    legendId: 'sfd-181-221',
    chosenChampionId: 'sfd-026-221', // Rumble, Hotheaded
    domains: ['Fury', 'Mind'],
    cards: {
      'sfd-026-221': 2, // +1 Champ = 3 Rumble, Hotheaded
      'sfd-089-221': 3, // Rumble, Scrapper (+1M to Mechs + Hold Mech token!)
      'sfd-182-221': 3, // Danger Zone (Sig Repeat +1M Mechs!)
      'sfd-007-221': 3, // Gem Jammer (Mech)
      'sfd-065-221': 3, // Forecaster (Mechs gain Vision!)
      'sfd-062-221': 3, // Bubble Bot (Ready another Mech!)
      'sfd-021-221': 3, // Ferrous Forerunner (Deathknell -> 2 Mechs!)
      'sfd-022-221': 2, // Long Sword
      'sfd-073-221': 3, // Experimental Hexplate
      'sfd-003-221': 2, // Blood Rush
      'ogn-009-298': 3, // Hextech Ray
      'ogn-024-298': 2, // Void Seeker
      'ogn-095-298': 3, // Stupefy
      'ogn-093-298': 2, // Smoke Screen
      'ogn-085-298': 2, // Falling Comet
    },
    runes: { 'ogn-007-298': 6, 'ogn-089a-298': 6 },
    battlefields: ['sfd-215-221', 'sfd-213-221', 'ogn-296-298'],
    showcaseIds: ['sfd-181-221', 'sfd-026-221', 'sfd-089-221', 'sfd-182-221'],
  },
  {
    id: 'renata-chem-baroness',
    name: 'Renata Chem-Baroness',
    tagline: 'Stockpile Gold from Holds & Honest Brokers, seize enemy titans with Hostile Takeover, and buy the winning point',
    archetype: 'Gold Control',
    setCode: 'sfd',
    tournament: {
      event: 'Riftbound Regional Qualifier — Bologna',
      placement: 'Best-Of Renata Glasc (#1 Renata)',
      tier: 'best-of',
      location: 'Bologna, Italy • Feb 2026',
    },
    legendId: 'sfd-201-221',
    chosenChampionId: 'sfd-088-221', // Renata Glasc, Mastermind
    domains: ['Mind', 'Order'],
    cards: {
      'sfd-088-221': 2, // +1 Champ = 3 Renata Glasc, Mastermind
      'sfd-171-221': 3, // Renata Glasc, Industrialist (Tokens enter ready!)
      'sfd-202-221': 3, // Hostile Takeover (Sig Hidden Mind Control!)
      'sfd-069-221': 3, // Plundering Poro (Conquer -> Gold)
      'sfd-155-221': 3, // Honest Broker (Deathknell -> Gold)
      'sfd-162-221': 3, // Blood Money (Kill <=2M -> Gold)
      'sfd-073-221': 2, // Experimental Hexplate
      'sfd-086-221': 2, // World Atlas
      'ogn-096-298': 3, // Watchful Sentry
      'ogn-211-298': 3, // Faithful Manufactor
      'ogn-216-298': 2, // Soaring Scout
      'ogn-095-298': 2, // Stupefy
      'ogn-085-298': 2, // Falling Comet
      'ogn-209-298': 3, // Cull the Weak
      'ogn-213-298': 3, // Hidden Blade
    },
    runes: { 'ogn-089a-298': 6, 'ogn-214-298': 6 },
    battlefields: ['sfd-220-221', 'sfd-215-221', 'ogn-293-298'],
    showcaseIds: ['sfd-201-221', 'sfd-088-221', 'sfd-171-221', 'sfd-202-221'],
  },
];

// Also include the 6 Domain Seals + iconic deck-builder staples so players have rich Deck Builder variety
const EXTRA_POOL_IDS = [
  'ogn-040-298', // Seal of Rage
  'ogn-081-298', // Seal of Focus
  'ogn-120-298', // Seal of Insight
  'ogn-163-298', // Seal of Strength
  'ogn-204-298', // Seal of Discord
  'ogn-245-298', // Seal of Unity
  'ogn-013-298', // Pouty Poro
  'ogn-035-298', // Vayne, Hunter
  'ogn-037-298', // Immortal Phoenix
  'ogn-064-298', // Wind Wall
  'ogn-098-298', // Energy Conduit
  'ogn-105-298', // Singularity
  'ogn-110-298', // Ekko, Recurrent
  'ogn-172-298', // Rebuke
  'ogn-184-298', // The Syren
  'ogn-219-298', // Vanguard Sergeant
  'ogn-234-298', // Harnessed Dragon
  // All 24 Proving Grounds (OGS) cards
  'ogs-001-024', 'ogs-002-024', 'ogs-003-024', 'ogs-004-024', 'ogs-005-024', 'ogs-006-024',
  'ogs-007-024', 'ogs-008-024', 'ogs-009-024', 'ogs-010-024', 'ogs-011-024', 'ogs-012-024',
  'ogs-013-024', 'ogs-014-024', 'ogs-015-024', 'ogs-016-024', 'ogs-017-024', 'ogs-018-024',
  'ogs-019-024', 'ogs-020-024', 'ogs-021-024', 'ogs-022-024', 'ogs-023-024', 'ogs-024-024',
];

// Collect all unique card codes referenced
const poolIds = new Set(EXTRA_POOL_IDS);
for (const d of DECK_SPECS) {
  poolIds.add(d.legendId);
  poolIds.add(d.chosenChampionId);
  for (const id of Object.keys(d.cards)) poolIds.add(id);
  for (const id of Object.keys(d.runes)) poolIds.add(id);
  for (const id of d.battlefields) poolIds.add(id);
}

// Parse keywords & values from official abilityEffective text
function parseKeywords(rawText) {
  const txt = rawText || '';
  const kws = [];
  let assaultValue = 0;
  let shieldValue = 0;
  let deflectValue = 0;

  const has = (re) => re.test(txt);

  if (has(/\[Accelerate\]/)) kws.push('Accelerate');
  if (has(/(^|\n)\[?Action\]?(\s|\(|$)/)) kws.push('Action');
  if (has(/(^|\n)\[Reaction\](\s|\(|$)/)) kws.push('Reaction');
  if (has(/\[Hidden\]/) && !/with \[Hidden\]|from \[Hidden\]|opponents' \[Hidden\]/i.test(txt.replace(/(^|\n)\[Hidden\]\s*\(/g, ''))) {
    kws.push('Hidden');
  }
  if (/^\[Hidden\]/m.test(txt) && !kws.includes('Hidden')) kws.push('Hidden');
  if (/^\[Legion\]/m.test(txt) || /\[Reaction\],\s*\[Legion\]/.test(txt)) kws.push('Legion');
  if (/^\[Deathknell\]/m.test(txt)) kws.push('Deathknell');
  if (/^\[Ganking\]/m.test(txt)) kws.push('Ganking');
  if (/^\[Tank\]/m.test(txt)) kws.push('Tank');
  if (/^\[Temporary\]/m.test(txt)) kws.push('Temporary');
  if (/^\[Vision\]/m.test(txt)) kws.push('Vision');
  if (/must be assigned combat damage last/i.test(txt)) kws.push('Backline');
  if (/^\[Equip\]/m.test(txt)) kws.push('Equip');
  if (/^\[Quick-Draw\]/m.test(txt)) kws.push('Quick-Draw');
  if (/^\[Weaponmaster\]/m.test(txt)) kws.push('Weaponmaster');
  if (/^\[Repeat\]/m.test(txt)) kws.push('Repeat');
  if (/^\[Unique\]/m.test(txt)) kws.push('Unique');

  let equipCostEnergy = 0;
  let equipCostPower = 0;
  const eqMatch = txt.match(/^\[Equip\]\s*([^\n(]+)/m);
  if (eqMatch) {
    const seg = eqMatch[1];
    const eNums = [...seg.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
    equipCostEnergy = eNums.reduce((s, n) => s + n, 0);
    equipCostPower = (seg.match(/\[[CA]\]/g) || []).length;
  }

  let repeatCostEnergy = 0;
  let repeatCostPower = 0;
  const repMatch = txt.match(/^\[Repeat\]\s*([^\n(]+)/m);
  if (repMatch) {
    const seg = repMatch[1];
    const eNums = [...seg.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
    repeatCostEnergy = eNums.reduce((s, n) => s + n, 0);
    repeatCostPower = (seg.match(/\[[CA]\]/g) || []).length;
  }

  const assaultMatch = txt.match(/^\[Assault(?:\s+(\d+))?\]/m);
  if (assaultMatch) {
    kws.push('Assault');
    assaultValue = assaultMatch[1] ? Number(assaultMatch[1]) : 1;
  }
  const shieldMatch = txt.match(/^\[Shield(?:\s+(\d+))?\]/m);
  if (shieldMatch) {
    kws.push('Shield');
    shieldValue = shieldMatch[1] ? Number(shieldMatch[1]) : 1;
  }
  const deflectMatch = txt.match(/^\[Deflect(?:\s+(\d+))?\]/m);
  if (deflectMatch) {
    kws.push('Deflect');
    deflectValue = deflectMatch[1] ? Number(deflectMatch[1]) : 1;
  }

  return {
    keywords: [...new Set(kws)],
    assaultValue,
    shieldValue,
    deflectValue,
    equipCostEnergy,
    equipCostPower,
    repeatCostEnergy,
    repeatCostPower,
  };
}

// Convert official symbol notation into clean original-wording rules summary (KB Rule 3 Mallet posture)
function rewriteRulesText(c) {
  const raw = (c.abilityEffective || '').trim();
  if (!raw) {
    if (c.cardType === 'Rune') {
      const dom = (c.domains && c.domains[0]) || 'Basic';
      return `Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 ${dom} Power.`;
    }
    return '';
  }
  // Strip parenthetical reminder text for clean, concise original card wording
  let lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  lines = lines.map((l) =>
    l
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\[S\]/g, 'Might')
      .replace(/\[M\]/g, 'Might')
      .replace(/\[T\]/g, 'Exhaust')
      .replace(/\[E\]/g, 'Exhaust')
      .replace(/\[A\]/g, ' 1 Power ')
      .replace(/\[C\]/g, ' 1 Domain Power ')
      .replace(/\[(\d+)\]/g, ' $1 Energy ')
      .replace(/Energy\s+1\s+(Domain\s+)?Power/g, 'Energy, 1 $1Power')
      .replace(/\[Add\]/g, 'Add')
      .replace(/\[Mighty\]/g, 'Mighty')
      .replace(/\[Hidden\]/g, 'Hidden')
      .replace(/\[Assault(\s+\d+)?\]/g, (_, n) => `Assault${n || ''}`)
      .replace(/\[Shield(\s+\d+)?\]/g, (_, n) => `Shield${n || ''}`)
      .replace(/\[Deflect(\s+\d+)?\]/g, (_, n) => `Deflect${n || ''}`)
      .replace(/\[Accelerate\]/g, 'Accelerate')
      .replace(/\[Action\]/g, 'Action')
      .replace(/\[Reaction\]/g, 'Reaction')
      .replace(/\[Legion\]/g, 'Legion')
      .replace(/\[Deathknell\]/g, 'Deathknell')
      .replace(/\[Ganking\]/g, 'Ganking')
      .replace(/\[Tank\]/g, 'Tank')
      .replace(/\[Temporary\]/g, 'Temporary')
      .replace(/\[Vision\]/g, 'Vision')
      .replace(/\[Equip\]/g, 'Equip')
      .replace(/\[Quick-Draw\]/g, 'Quick-Draw')
      .replace(/\[Weaponmaster\]/g, 'Weaponmaster')
      .replace(/\[Repeat\]/g, 'Repeat')
      .replace(/\[Unique\]/g, 'Unique')
      .replace(/\[>\]/g, '—')
      .replace(/\s+/g, ' ')
      .trim()
  );
  return lines.join(' • ');
}

// Detect activated abilities on Legends, Gear, and Units
function parseActivated(c) {
  const raw = c.abilityEffective || '';
  if (c.cardType === 'Spell' || c.cardType === 'Battlefield' || c.cardType === 'Rune') return {};
  // Seal gears & Legend/Unit tap abilities
  const code = c.cardCode;
  const activatedMap = {
    // Legends
    'ogn-247-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Kai'Sa
    'ogn-253-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Darius
    'ogn-257-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // Lee Sin
    'ogn-259-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 2, activatedCostPower: 0, activatedExhausts: true }, // Yasuo
    'ogn-263-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // Teemo
    'ogn-265-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // Viktor
    'ogn-267-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Miss Fortune
    // Gear
    'ogn-040-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-081-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-120-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-163-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-204-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-245-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true },
    'ogn-017-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Iron Ballista
    'ogn-021-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Sun Disc
    'ogn-032-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Ravenborn Tome
    'ogn-090-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Orb of Regret
    'ogn-098-298': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Energy Conduit
    'ogn-124-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Arena Bar
    'ogn-184-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // The Syren
    'ogn-212-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: false }, // Forge of the Future (kill self)
    // Units with activated abilities
    'ogn-036-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: false }, // Vi, Destructive
    'ogn-078-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Lee Sin, Ascetic
    'ogn-164a-298': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: false }, // Sett, Brawler
    'ogs-014-024': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Lux, Crownguard (+2 Spell Energy)
    // Spiritforged Legends & Units
    'sfd-189-221': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Ornn Legend (+1 Gear Power)
    'sfd-193-221': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // Jax Legend (Attach Equipment)
    'sfd-197-221': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 0, activatedExhausts: true }, // Azir Legend (Sand Soldier token)
    'sfd-199-221': { hasActivated: true, activatedTiming: 'reaction', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true }, // Ezreal Legend (Draw 1)
    'sfd-050-221': { hasActivated: true, activatedTiming: 'action', activatedCostEnergy: 0, activatedCostPower: 1, activatedExhausts: false }, // Azir, Ascendant
    'sfd-082-221': { hasActivated: true, activatedTiming: 'action', activatedCostEnergy: 0, activatedCostPower: 1, activatedExhausts: false }, // Ezreal, Dashing
    'sfd-088-221': { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 1, activatedCostPower: 1, activatedExhausts: false }, // Renata Glasc, Mastermind
  };
  return activatedMap[code] || (raw.includes('[T]:') ? { hasActivated: true, activatedTiming: 'main', activatedCostEnergy: 0, activatedCostPower: 0, activatedExhausts: true } : {});
}

// Build sorted card records
const cardDefs = {};
for (const id of [...poolIds].sort()) {
  const c = requireCard(id);
  const { keywords, assaultValue, shieldValue, deflectValue, equipCostEnergy, equipCostPower, repeatCostEnergy, repeatCostPower } = parseKeywords(c.abilityEffective);
  const labels = c.cardTypeLabels || [];
  const domains = (c.domains || []).filter((d) => ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'].includes(d));
  const act = parseActivated(c);
  const isEquipment = (c.tags || []).includes('Equipment') || keywords.includes('Equip');
  cardDefs[id] = {
    id,
    name: c.name,
    ...(c.subtitle ? { subtitle: c.subtitle } : {}),
    fullName: c.fullName,
    setCode: c.setCode,
    rarity: c.rarity || 'Common',
    cardType: c.cardType,
    isChampion: labels.includes('Champion'),
    isSignature: labels.includes('Signature'),
    ...(isEquipment ? { isEquipment: true, equipCostEnergy, equipCostPower } : {}),
    ...(keywords.includes('Repeat') ? { repeatCostEnergy, repeatCostPower } : {}),
    domains,
    tags: c.tags || [],
    energy: c.energy ?? 0,
    power: c.power ?? 0,
    might: c.might ?? 0,
    keywords,
    ...(assaultValue ? { assaultValue } : {}),
    ...(shieldValue ? { shieldValue } : {}),
    ...(deflectValue ? { deflectValue } : {}),
    rulesText: rewriteRulesText(c),
    effectId: id,
    ...act,
  };
}

// Emit src/data/tokens.ts
const tokensTs = `// Official Riftbound: Origins Unit Tokens
import type { CardDef } from '../engine/types.ts';

export const TOKENS: Record<string, CardDef> = {
  'tok-recruit': {
    id: 'tok-recruit',
    name: 'Recruit',
    fullName: 'Recruit',
    setCode: 'ogn',
    rarity: 'Token',
    cardType: 'Unit',
    isChampion: false,
    isSignature: false,
    isToken: true,
    domains: [],
    tags: ['Recruit'],
    energy: 0,
    power: 0,
    might: 1,
    keywords: [],
    rulesText: '1 Might Recruit token.',
    effectId: 'tok-recruit',
  },
  'tok-sprite': {
    id: 'tok-sprite',
    name: 'Sprite',
    fullName: 'Sprite',
    setCode: 'ogn',
    rarity: 'Token',
    cardType: 'Unit',
    isChampion: false,
    isSignature: false,
    isToken: true,
    domains: [],
    tags: ['Fae'],
    energy: 0,
    power: 0,
    might: 3,
    keywords: ['Temporary'],
    rulesText: 'Temporary — Kill this unit at the start of your Beginning Phase before scoring.',
    effectId: 'tok-sprite',
  },
  'tok-gold': {
    id: 'tok-gold',
    name: 'Gold',
    fullName: 'Gold',
    setCode: 'sfd',
    rarity: 'Token',
    cardType: 'Gear',
    isChampion: false,
    isSignature: false,
    isToken: true,
    domains: [],
    tags: ['Gold'],
    energy: 0,
    power: 0,
    might: 0,
    keywords: ['Reaction'],
    rulesText: 'Kill this, Exhaust: Reaction — Add 1 Any Power.',
    effectId: 'tok-gold',
    hasActivated: true,
    activatedTiming: 'reaction',
    activatedCostEnergy: 0,
    activatedCostPower: 0,
    activatedExhausts: true,
  },
  'tok-sand-soldier': {
    id: 'tok-sand-soldier',
    name: 'Sand Soldier',
    fullName: 'Sand Soldier',
    setCode: 'sfd',
    rarity: 'Token',
    cardType: 'Unit',
    isChampion: false,
    isSignature: false,
    isToken: true,
    domains: [],
    tags: ['Sand Soldier'],
    energy: 0,
    power: 0,
    might: 2,
    keywords: [],
    rulesText: '2 Might Sand Soldier token.',
    effectId: 'tok-sand-soldier',
  },
  'tok-mech': {
    id: 'tok-mech',
    name: 'Mech',
    fullName: 'Mech',
    setCode: 'sfd',
    rarity: 'Token',
    cardType: 'Unit',
    isChampion: false,
    isSignature: false,
    isToken: true,
    domains: [],
    tags: ['Mech'],
    energy: 0,
    power: 0,
    might: 3,
    keywords: [],
    rulesText: '3 Might Mech token.',
    effectId: 'tok-mech',
  },
};
`;

// Emit src/data/cards.ts
const cardsTs = `// Generated from official Riftbound: Origins card data via tools/build-card-data.mjs
// Audited 1:1 against docs/sources/cards.json by tools/audit-cards.ts
import type { CardDef } from '../engine/types.ts';
import { TOKENS } from './tokens.ts';

export const BASE_CARDS: Record<string, CardDef> = ${JSON.stringify(cardDefs, null, 2)};

export const CARDS: Record<string, CardDef> = {
  ...BASE_CARDS,
  ...TOKENS,
};

export const BASIC_RUNE_BY_DOMAIN = {
  Fury: 'ogn-007-298',
  Calm: 'ogn-042-298',
  Mind: 'ogn-089a-298',
  Body: 'ogn-126-298',
  Chaos: 'ogn-166-298',
  Order: 'ogn-214-298',
} as const;
`;

// Emit src/data/decks.ts
const decksTs = `// 12 Competitive Riftbound: Origins Champion Legend Decks (balanced across all 6 Domains)
import type { DeckPreset } from '../engine/types.ts';

export const DECKS: DeckPreset[] = ${JSON.stringify(DECK_SPECS, null, 2)};

export const DECK_BY_ID: Record<string, DeckPreset> = Object.fromEntries(
  DECKS.map((d) => [d.id, d])
);
`;

// Emit src/data/defects.ts
const defectsTs = `// Known content defects register — any card listed here is blocked by tools/validate-data.ts
export const DEFECTS: Record<string, string> = {};
`;

fs.mkdirSync(path.resolve('src/data'), { recursive: true });
fs.writeFileSync(path.resolve('src/data/tokens.ts'), tokensTs, 'utf8');
fs.writeFileSync(path.resolve('src/data/cards.ts'), cardsTs, 'utf8');
fs.writeFileSync(path.resolve('src/data/decks.ts'), decksTs, 'utf8');
fs.writeFileSync(path.resolve('src/data/defects.ts'), defectsTs, 'utf8');

console.log(`Built ${Object.keys(cardDefs).length} Origins cards + 2 tokens + ${DECK_SPECS.length} Champion Legend decks.`);
