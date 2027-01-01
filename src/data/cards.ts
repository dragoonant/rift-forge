// Generated from official Riftbound: Origins card data via tools/build-card-data.mjs
// Audited 1:1 against docs/sources/cards.json by tools/audit-cards.ts
import type { CardDef } from '../engine/types.ts';
import { TOKENS } from './tokens.ts';

export const BASE_CARDS: Record<string, CardDef> = {
  "ogn-001-298": {
    "id": "ogn-001-298",
    "name": "Blazing Scorcher",
    "fullName": "Blazing Scorcher",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Dragon",
      "Noxus"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate",
    "effectId": "ogn-001-298"
  },
  "ogn-003-298": {
    "id": "ogn-003-298",
    "name": "Chemtech Enforcer",
    "fullName": "Chemtech Enforcer",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Zaun"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 2,
    "rulesText": "Assault 2 • When you play me, discard 1.",
    "effectId": "ogn-003-298"
  },
  "ogn-004-298": {
    "id": "ogn-004-298",
    "name": "Cleave",
    "fullName": "Cleave",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give a unit Assault 3 this turn.",
    "effectId": "ogn-004-298"
  },
  "ogn-005-298": {
    "id": "ogn-005-298",
    "name": "Disintegrate",
    "fullName": "Disintegrate",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 3 to a unit at a battlefield. If this kills it, do this: draw 1.",
    "effectId": "ogn-005-298"
  },
  "ogn-006-298": {
    "id": "ogn-006-298",
    "name": "Flame Chompers",
    "fullName": "Flame Chompers",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Zaun"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When you discard me, you may pay 1 Domain Power to play me.",
    "effectId": "ogn-006-298"
  },
  "ogn-007-298": {
    "id": "ogn-007-298",
    "name": "Fury Rune",
    "fullName": "Fury Rune",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Fury Power.",
    "effectId": "ogn-007-298"
  },
  "ogn-008-298": {
    "id": "ogn-008-298",
    "name": "Get Excited!",
    "fullName": "Get Excited!",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Discard 1. Deal its Energy cost as damage to a unit at a battlefield.",
    "effectId": "ogn-008-298"
  },
  "ogn-009-298": {
    "id": "ogn-009-298",
    "name": "Hextech Ray",
    "fullName": "Hextech Ray",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 3 to a unit at a battlefield.",
    "effectId": "ogn-009-298"
  },
  "ogn-010-298": {
    "id": "ogn-010-298",
    "name": "Legion Rearguard",
    "fullName": "Legion Rearguard",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Trifarian",
      "Noxus"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate",
    "effectId": "ogn-010-298"
  },
  "ogn-012-298": {
    "id": "ogn-012-298",
    "name": "Noxus Hopeful",
    "fullName": "Noxus Hopeful",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Trifarian",
      "Noxus"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Legion — I cost 2 Energy less.",
    "effectId": "ogn-012-298"
  },
  "ogn-013-298": {
    "id": "ogn-013-298",
    "name": "Pouty Poro",
    "fullName": "Pouty Poro",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Poro"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect",
    "effectId": "ogn-013-298"
  },
  "ogn-014-298": {
    "id": "ogn-014-298",
    "name": "Sky Splitter",
    "fullName": "Sky Splitter",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 8,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • This spell's Energy cost is reduced by the highest Might among units you control. • Deal 5 to a unit at a battlefield.",
    "effectId": "ogn-014-298"
  },
  "ogn-015-298": {
    "id": "ogn-015-298",
    "name": "Captain Farron",
    "fullName": "Captain Farron",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Trifarian",
      "Noxus"
    ],
    "energy": 4,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "Other friendly units here have Assault.",
    "effectId": "ogn-015-298"
  },
  "ogn-016-298": {
    "id": "ogn-016-298",
    "name": "Dangerous Duo",
    "fullName": "Dangerous Duo",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Mech",
      "Bandle City"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Legion — When you play me, give a unit +2 Might this turn.",
    "effectId": "ogn-016-298"
  },
  "ogn-017-298": {
    "id": "ogn-017-298",
    "name": "Iron Ballista",
    "fullName": "Iron Ballista",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "This enters exhausted. • Exhaust: Deal 2 to a unit at a battlefield.",
    "effectId": "ogn-017-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-019-298": {
    "id": "ogn-019-298",
    "name": "Raging Soul",
    "fullName": "Raging Soul",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Spirit",
      "Shadow Isles"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "If you've discarded a card this turn, I have Assault and Ganking.",
    "effectId": "ogn-019-298"
  },
  "ogn-021-298": {
    "id": "ogn-021-298",
    "name": "Sun Disc",
    "fullName": "Sun Disc",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Legion — The next unit you play this turn enters ready.",
    "effectId": "ogn-021-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-024-298": {
    "id": "ogn-024-298",
    "name": "Void Seeker",
    "fullName": "Void Seeker",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 4 to a unit at a battlefield. Draw 1.",
    "effectId": "ogn-024-298"
  },
  "ogn-027-298": {
    "id": "ogn-027-298",
    "name": "Darius",
    "subtitle": "Trifarian",
    "fullName": "Darius, Trifarian",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Trifarian",
      "Darius",
      "Noxus"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you play your second card in a turn, give me +2 Might this turn and ready me.",
    "effectId": "ogn-027-298"
  },
  "ogn-028-298": {
    "id": "ogn-028-298",
    "name": "Draven",
    "subtitle": "Showboat",
    "fullName": "Draven, Showboat",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Draven",
      "Noxus"
    ],
    "energy": 5,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "My Might is increased by your points.",
    "effectId": "ogn-028-298"
  },
  "ogn-029-298": {
    "id": "ogn-029-298",
    "name": "Falling Star",
    "fullName": "Falling Star",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 2,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 3 to a unit. • Deal 3 to a unit.",
    "effectId": "ogn-029-298"
  },
  "ogn-030-298": {
    "id": "ogn-030-298",
    "name": "Jinx",
    "subtitle": "Demolitionist",
    "fullName": "Jinx, Demolitionist",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Jinx",
      "Zaun"
    ],
    "energy": 3,
    "power": 1,
    "might": 4,
    "keywords": [
      "Accelerate",
      "Assault"
    ],
    "assaultValue": 2,
    "rulesText": "Accelerate • Assault 2 • When you play me, discard 2.",
    "effectId": "ogn-030-298"
  },
  "ogn-032-298": {
    "id": "ogn-032-298",
    "name": "Ravenborn Tome",
    "fullName": "Ravenborn Tome",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: The next spell you play this turn deals 1 Bonus Damage.",
    "effectId": "ogn-032-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-034-298": {
    "id": "ogn-034-298",
    "name": "Tryndamere",
    "subtitle": "Barbarian",
    "fullName": "Tryndamere, Barbarian",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Tryndamere",
      "Freljord"
    ],
    "energy": 7,
    "power": 2,
    "might": 8,
    "keywords": [],
    "rulesText": "When I conquer after an attack, if you assigned 5 or more excess damage to enemy units, you score 1 point.",
    "effectId": "ogn-034-298"
  },
  "ogn-035-298": {
    "id": "ogn-035-298",
    "name": "Vayne",
    "subtitle": "Hunter",
    "fullName": "Vayne, Hunter",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Vayne",
      "Demacia"
    ],
    "energy": 4,
    "power": 1,
    "might": 2,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 3,
    "rulesText": "Assault 3 • If an opponent controls a battlefield, I enter ready. • When I conquer, you may pay 1 Energy to return me to my owner's hand.",
    "effectId": "ogn-035-298"
  },
  "ogn-036-298": {
    "id": "ogn-036-298",
    "name": "Vi",
    "subtitle": "Destructive",
    "fullName": "Vi, Destructive",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Vi",
      "Piltover"
    ],
    "energy": 2,
    "power": 1,
    "might": 3,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "Ganking • Recycle 1 from your trash: Give me +1 Might this turn.",
    "effectId": "ogn-036-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": false
  },
  "ogn-037-298": {
    "id": "ogn-037-298",
    "name": "Immortal Phoenix",
    "fullName": "Immortal Phoenix",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Spirit"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 2,
    "rulesText": "Assault 2 • When you kill a unit with a spell, you may pay 1 Energy, 1 Domain Power to play me from your trash.",
    "effectId": "ogn-037-298"
  },
  "ogn-039-298": {
    "id": "ogn-039-298",
    "name": "Kai'Sa",
    "subtitle": "Survivor",
    "fullName": "Kai'Sa, Survivor",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Kai'Sa",
      "The Void"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • When I conquer, draw 1.",
    "effectId": "ogn-039-298"
  },
  "ogn-040-298": {
    "id": "ogn-040-298",
    "name": "Seal of Rage",
    "fullName": "Seal of Rage",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-040-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-041-298": {
    "id": "ogn-041-298",
    "name": "Volibear",
    "subtitle": "Furious",
    "fullName": "Volibear, Furious",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Volibear",
      "Freljord"
    ],
    "energy": 10,
    "power": 2,
    "might": 9,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 2,
    "rulesText": "Deflect 2 • When I attack, deal 5 damage split among any number of enemy units here.",
    "effectId": "ogn-041-298"
  },
  "ogn-042-298": {
    "id": "ogn-042-298",
    "name": "Calm Rune",
    "fullName": "Calm Rune",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Calm Power.",
    "effectId": "ogn-042-298"
  },
  "ogn-043-298": {
    "id": "ogn-043-298",
    "name": "Charm",
    "fullName": "Charm",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Move an enemy unit.",
    "effectId": "ogn-043-298"
  },
  "ogn-044-298": {
    "id": "ogn-044-298",
    "name": "Clockwork Keeper",
    "fullName": "Clockwork Keeper",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Shurima"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "You may pay 1 Domain Power as an additional cost to play me. • When you play me, if you paid the additional cost, draw 1.",
    "effectId": "ogn-044-298"
  },
  "ogn-045-298": {
    "id": "ogn-045-298",
    "name": "Defy",
    "fullName": "Defy",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Counter a spell that costs no more than 4 Energy and no more than 1 Power .",
    "effectId": "ogn-045-298"
  },
  "ogn-046-298": {
    "id": "ogn-046-298",
    "name": "En Garde",
    "fullName": "En Garde",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give a friendly unit +1 Might this turn, then an additional +1 Might this turn if it is the only unit you control there.",
    "effectId": "ogn-046-298"
  },
  "ogn-050-298": {
    "id": "ogn-050-298",
    "name": "Rune Prison",
    "fullName": "Rune Prison",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Stun a unit.",
    "effectId": "ogn-050-298"
  },
  "ogn-051-298": {
    "id": "ogn-051-298",
    "name": "Solari Shieldbearer",
    "fullName": "Solari Shieldbearer",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Mount Targon"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play me, stun a unit.",
    "effectId": "ogn-051-298"
  },
  "ogn-052-298": {
    "id": "ogn-052-298",
    "name": "Stalwart Poro",
    "fullName": "Stalwart Poro",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Poro"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield",
    "effectId": "ogn-052-298"
  },
  "ogn-053-298": {
    "id": "ogn-053-298",
    "name": "Stand United",
    "fullName": "Stand United",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Buff a friendly unit. Buffs give an additional +1 Might to friendly units this turn.",
    "effectId": "ogn-053-298"
  },
  "ogn-054-298": {
    "id": "ogn-054-298",
    "name": "Sunlit Guardian",
    "fullName": "Sunlit Guardian",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Shurima"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Tank",
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • Tank",
    "effectId": "ogn-054-298"
  },
  "ogn-055-298": {
    "id": "ogn-055-298",
    "name": "Wielder of Water",
    "fullName": "Wielder of Water",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ionia"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "While I'm attacking or defending alone, I have +2 Might.",
    "effectId": "ogn-055-298"
  },
  "ogn-057-298": {
    "id": "ogn-057-298",
    "name": "Block",
    "fullName": "Block",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Give a unit Shield 3 and Tank this turn.",
    "effectId": "ogn-057-298"
  },
  "ogn-058-298": {
    "id": "ogn-058-298",
    "name": "Discipline",
    "fullName": "Discipline",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give a unit +2 Might this turn. Draw 1.",
    "effectId": "ogn-058-298"
  },
  "ogn-059-298": {
    "id": "ogn-059-298",
    "name": "Eclipse Herald",
    "fullName": "Eclipse Herald",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Bird",
      "Mount Targon"
    ],
    "energy": 7,
    "power": 1,
    "might": 7,
    "keywords": [],
    "rulesText": "When you stun an enemy unit, ready me and give me +1 Might this turn.",
    "effectId": "ogn-059-298"
  },
  "ogn-061-298": {
    "id": "ogn-061-298",
    "name": "Poro Herder",
    "fullName": "Poro Herder",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Freljord"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, if you control a Poro, buff me and draw 1.",
    "effectId": "ogn-061-298"
  },
  "ogn-063-298": {
    "id": "ogn-063-298",
    "name": "Spirit's Refuge",
    "fullName": "Spirit's Refuge",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play this, buff a friendly unit. • Friendly buffed units have Deflect if they didn't already.",
    "effectId": "ogn-063-298"
  },
  "ogn-064-298": {
    "id": "ogn-064-298",
    "name": "Wind Wall",
    "fullName": "Wind Wall",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 3,
    "power": 2,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Counter a spell.",
    "effectId": "ogn-064-298"
  },
  "ogn-065-298": {
    "id": "ogn-065-298",
    "name": "Wizened Elder",
    "fullName": "Wizened Elder",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ionia"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "While I'm buffed, I have an additional +1 Might.",
    "effectId": "ogn-065-298"
  },
  "ogn-066a-298": {
    "id": "ogn-066a-298",
    "name": "Ahri",
    "subtitle": "Alluring",
    "fullName": "Ahri, Alluring",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ahri",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When I hold, you score 1 point.",
    "effectId": "ogn-066a-298"
  },
  "ogn-072-298": {
    "id": "ogn-072-298",
    "name": "Solari Shrine",
    "fullName": "Solari Shrine",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you kill a stunned enemy unit, you may exhaust this to draw 1.",
    "effectId": "ogn-072-298"
  },
  "ogn-073-298": {
    "id": "ogn-073-298",
    "name": "Sona",
    "subtitle": "Harmonious",
    "fullName": "Sona, Harmonious",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Sona",
      "Demacia"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "At the end of your turn, if I'm at a battlefield, ready up to 4 friendly runes.",
    "effectId": "ogn-073-298"
  },
  "ogn-074-298": {
    "id": "ogn-074-298",
    "name": "Taric",
    "subtitle": "Protector",
    "fullName": "Taric, Protector",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Taric",
      "Mount Targon"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Tank",
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • Tank • Other friendly units here have Shield.",
    "effectId": "ogn-074-298"
  },
  "ogn-076-298": {
    "id": "ogn-076-298",
    "name": "Yasuo",
    "subtitle": "Remorseful",
    "fullName": "Yasuo, Remorseful",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Yasuo",
      "Ionia"
    ],
    "energy": 6,
    "power": 2,
    "might": 6,
    "keywords": [],
    "rulesText": "When I attack, deal damage equal to my Might to an enemy unit here.",
    "effectId": "ogn-076-298"
  },
  "ogn-077-298": {
    "id": "ogn-077-298",
    "name": "Zhonya's Hourglass",
    "fullName": "Zhonya's Hourglass",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • If a friendly unit would die, kill this instead. Heal that unit, exhaust it, and recall it.",
    "effectId": "ogn-077-298"
  },
  "ogn-078-298": {
    "id": "ogn-078-298",
    "name": "Lee Sin",
    "subtitle": "Ascetic",
    "fullName": "Lee Sin, Ascetic",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Lee Sin",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • Exhaust: Buff me. • I can have any number of buffs.",
    "effectId": "ogn-078-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-079a-298": {
    "id": "ogn-079a-298",
    "name": "Leona",
    "subtitle": "Zealot",
    "fullName": "Leona, Zealot",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Leona",
      "Mount Targon"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "If an opponent's score is within 3 points of the Victory Score, I enter ready. • Stunned enemy units here have -8 Might, to a minimum of 1 Might.",
    "effectId": "ogn-079a-298"
  },
  "ogn-081-298": {
    "id": "ogn-081-298",
    "name": "Seal of Focus",
    "fullName": "Seal of Focus",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-081-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-083-298": {
    "id": "ogn-083-298",
    "name": "Consult the Past",
    "fullName": "Consult the Past",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction",
      "Hidden"
    ],
    "rulesText": "Hidden • Reaction • Draw 2.",
    "effectId": "ogn-083-298"
  },
  "ogn-084-298": {
    "id": "ogn-084-298",
    "name": "Eager Apprentice",
    "fullName": "Eager Apprentice",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Piltover"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "While I'm at a battlefield, the Energy costs for spells you play is reduced by 1 Energy , to a minimum of 1 Energy .",
    "effectId": "ogn-084-298"
  },
  "ogn-085-298": {
    "id": "ogn-085-298",
    "name": "Falling Comet",
    "fullName": "Falling Comet",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 5,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 6 to a unit at a battlefield.",
    "effectId": "ogn-085-298"
  },
  "ogn-087-298": {
    "id": "ogn-087-298",
    "name": "Lecturing Yordle",
    "fullName": "Lecturing Yordle",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Yordle",
      "Bandle City"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Tank"
    ],
    "rulesText": "Tank • When you play me, draw 1.",
    "effectId": "ogn-087-298"
  },
  "ogn-089a-298": {
    "id": "ogn-089a-298",
    "name": "Mind Rune",
    "fullName": "Mind Rune",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Mind Power.",
    "effectId": "ogn-089a-298"
  },
  "ogn-090-298": {
    "id": "ogn-090-298",
    "name": "Orb of Regret",
    "fullName": "Orb of Regret",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Give a unit -1 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-090-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-092-298": {
    "id": "ogn-092-298",
    "name": "Riptide Rex",
    "fullName": "Riptide Rex",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 6,
    "power": 2,
    "might": 6,
    "keywords": [],
    "rulesText": "When you play me, deal 6 to an enemy unit at a battlefield.",
    "effectId": "ogn-092-298"
  },
  "ogn-093-298": {
    "id": "ogn-093-298",
    "name": "Smoke Screen",
    "fullName": "Smoke Screen",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give a unit -4 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-093-298"
  },
  "ogn-094-298": {
    "id": "ogn-094-298",
    "name": "Sprite Call",
    "fullName": "Sprite Call",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Play a ready 3 Might Sprite unit token with Temporary.",
    "effectId": "ogn-094-298"
  },
  "ogn-095-298": {
    "id": "ogn-095-298",
    "name": "Stupefy",
    "fullName": "Stupefy",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give a unit -1 Might this turn, to a minimum of 1 Might. Draw 1.",
    "effectId": "ogn-095-298"
  },
  "ogn-096-298": {
    "id": "ogn-096-298",
    "name": "Watchful Sentry",
    "fullName": "Watchful Sentry",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Freljord"
    ],
    "energy": 2,
    "power": 0,
    "might": 1,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Draw 1.",
    "effectId": "ogn-096-298"
  },
  "ogn-097-298": {
    "id": "ogn-097-298",
    "name": "Blastcone Fae",
    "fullName": "Blastcone Fae",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Fae",
      "Bandle City"
    ],
    "energy": 2,
    "power": 1,
    "might": 2,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • When you play me, give a unit -2 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-097-298"
  },
  "ogn-098-298": {
    "id": "ogn-098-298",
    "name": "Energy Conduit",
    "fullName": "Energy Conduit",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Energy .",
    "effectId": "ogn-098-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-100-298": {
    "id": "ogn-100-298",
    "name": "Gemcraft Seer",
    "fullName": "Gemcraft Seer",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Mount Targon"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Vision"
    ],
    "rulesText": "Vision • Other friendly units have Vision.",
    "effectId": "ogn-100-298"
  },
  "ogn-101-298": {
    "id": "ogn-101-298",
    "name": "Mushroom Pouch",
    "fullName": "Mushroom Pouch",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At the start of your Beginning Phase, if you control a facedown card at a battlefield, draw 1.",
    "effectId": "ogn-101-298"
  },
  "ogn-103-298": {
    "id": "ogn-103-298",
    "name": "Ravenbloom Student",
    "fullName": "Ravenbloom Student",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Noxus"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play a spell, give me +1 Might this turn.",
    "effectId": "ogn-103-298"
  },
  "ogn-104-298": {
    "id": "ogn-104-298",
    "name": "Retreat",
    "fullName": "Retreat",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Return a friendly unit to its owner's hand. Its owner channels 1 rune exhausted.",
    "effectId": "ogn-104-298"
  },
  "ogn-105-298": {
    "id": "ogn-105-298",
    "name": "Singularity",
    "fullName": "Singularity",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 6,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 6 to each of up to two units.",
    "effectId": "ogn-105-298"
  },
  "ogn-106-298": {
    "id": "ogn-106-298",
    "name": "Sprite Mother",
    "fullName": "Sprite Mother",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Fae"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, play a ready 3 Might Sprite unit token with Temporary here.",
    "effectId": "ogn-106-298"
  },
  "ogn-110-298": {
    "id": "ogn-110-298",
    "name": "Ekko",
    "subtitle": "Recurrent",
    "fullName": "Ekko, Recurrent",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ekko",
      "Zaun"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Accelerate",
      "Deathknell"
    ],
    "rulesText": "Accelerate • Deathknell — Recycle me to ready your runes.",
    "effectId": "ogn-110-298"
  },
  "ogn-112a-298": {
    "id": "ogn-112a-298",
    "name": "Kai'Sa",
    "subtitle": "Evolutionary",
    "fullName": "Kai'Sa, Evolutionary",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Kai'Sa",
      "The Void"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "Ganking • When I conquer, you may play a spell from your trash with Energy cost less than your points without paying its Energy cost. Then recycle it.",
    "effectId": "ogn-112a-298"
  },
  "ogn-114-298": {
    "id": "ogn-114-298",
    "name": "Progress Day",
    "fullName": "Progress Day",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 6,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Draw 4.",
    "effectId": "ogn-114-298"
  },
  "ogn-116-298": {
    "id": "ogn-116-298",
    "name": "Thousand-Tailed Watcher",
    "fullName": "Thousand-Tailed Watcher",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ionia"
    ],
    "energy": 7,
    "power": 1,
    "might": 7,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • When you play me, give enemy units -3 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-116-298"
  },
  "ogn-117-298": {
    "id": "ogn-117-298",
    "name": "Viktor",
    "subtitle": "Innovator",
    "fullName": "Viktor, Innovator",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Viktor",
      "Zaun"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play a card on an opponent's turn, play a 1 Might Recruit unit token in your base.",
    "effectId": "ogn-117-298"
  },
  "ogn-118-298": {
    "id": "ogn-118-298",
    "name": "Wraith of Echoes",
    "fullName": "Wraith of Echoes",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Spirit",
      "Shadow Isles"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "The first time another friendly unit dies each turn, draw 1.",
    "effectId": "ogn-118-298"
  },
  "ogn-119a-298": {
    "id": "ogn-119a-298",
    "name": "Ahri",
    "subtitle": "Inquisitive",
    "fullName": "Ahri, Inquisitive",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ahri",
      "Ionia"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When I attack or defend, give an enemy unit here -2 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-119a-298"
  },
  "ogn-120-298": {
    "id": "ogn-120-298",
    "name": "Seal of Insight",
    "fullName": "Seal of Insight",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-120-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-121-298": {
    "id": "ogn-121-298",
    "name": "Teemo",
    "subtitle": "Strategist",
    "fullName": "Teemo, Strategist",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Yordle",
      "Teemo",
      "Bandle City"
    ],
    "energy": 2,
    "power": 1,
    "might": 2,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • When I defend, choose an enemy unit here and reveal the top 5 cards of your Main Deck. Deal 1 to that unit for each card with Hidden revealed this way, then recycle the revealed cards.",
    "effectId": "ogn-121-298"
  },
  "ogn-124-298": {
    "id": "ogn-124-298",
    "name": "Arena Bar",
    "fullName": "Arena Bar",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Buff an exhausted friendly unit.",
    "effectId": "ogn-124-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-125-298": {
    "id": "ogn-125-298",
    "name": "Bilgewater Bully",
    "fullName": "Bilgewater Bully",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Bilgewater"
    ],
    "energy": 6,
    "power": 0,
    "might": 6,
    "keywords": [],
    "rulesText": "While I'm buffed, I have Ganking.",
    "effectId": "ogn-125-298"
  },
  "ogn-126-298": {
    "id": "ogn-126-298",
    "name": "Body Rune",
    "fullName": "Body Rune",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Body Power.",
    "effectId": "ogn-126-298"
  },
  "ogn-127-298": {
    "id": "ogn-127-298",
    "name": "Cannon Barrage",
    "fullName": "Cannon Barrage",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Deal 2 to all enemy units in combat.",
    "effectId": "ogn-127-298"
  },
  "ogn-128-298": {
    "id": "ogn-128-298",
    "name": "Challenge",
    "fullName": "Challenge",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Choose a friendly unit and an enemy unit. They deal damage equal to their Mights to each other.",
    "effectId": "ogn-128-298"
  },
  "ogn-129-298": {
    "id": "ogn-129-298",
    "name": "Confront",
    "fullName": "Confront",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Units you play this turn enter ready. Draw 1.",
    "effectId": "ogn-129-298"
  },
  "ogn-130-298": {
    "id": "ogn-130-298",
    "name": "Crackshot Corsair",
    "fullName": "Crackshot Corsair",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When I attack, deal 1 to an enemy unit here.",
    "effectId": "ogn-130-298"
  },
  "ogn-131-298": {
    "id": "ogn-131-298",
    "name": "Dune Drake",
    "fullName": "Dune Drake",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Dragon",
      "Shurima"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [],
    "rulesText": "When I attack, give me +2 Might this turn if there is a ready enemy unit here.",
    "effectId": "ogn-131-298"
  },
  "ogn-132-298": {
    "id": "ogn-132-298",
    "name": "First Mate",
    "fullName": "First Mate",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, ready another unit.",
    "effectId": "ogn-132-298"
  },
  "ogn-133-298": {
    "id": "ogn-133-298",
    "name": "Flurry of Blades",
    "fullName": "Flurry of Blades",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Deal 1 to all units at battlefields.",
    "effectId": "ogn-133-298"
  },
  "ogn-134-298": {
    "id": "ogn-134-298",
    "name": "Mobilize",
    "fullName": "Mobilize",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Channel 1 rune exhausted. If you can't, draw 1.",
    "effectId": "ogn-134-298"
  },
  "ogn-135-298": {
    "id": "ogn-135-298",
    "name": "Pakaa Cub",
    "fullName": "Pakaa Cub",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Cat",
      "Ixtal"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden",
    "effectId": "ogn-135-298"
  },
  "ogn-136-298": {
    "id": "ogn-136-298",
    "name": "Pit Rookie",
    "fullName": "Pit Rookie",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Bilgewater"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play me, buff another friendly unit.",
    "effectId": "ogn-136-298"
  },
  "ogn-137-298": {
    "id": "ogn-137-298",
    "name": "Stormclaw Ursine",
    "fullName": "Stormclaw Ursine",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Freljord"
    ],
    "energy": 7,
    "power": 0,
    "might": 6,
    "keywords": [
      "Tank"
    ],
    "rulesText": "Tank • When you play me, channel 1 rune exhausted.",
    "effectId": "ogn-137-298"
  },
  "ogn-138-298": {
    "id": "ogn-138-298",
    "name": "Catalyst of Aeons",
    "fullName": "Catalyst of Aeons",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Channel 2 runes exhausted. If you couldn't channel 2 runes this way, draw 1.",
    "effectId": "ogn-138-298"
  },
  "ogn-139-298": {
    "id": "ogn-139-298",
    "name": "Cithria of Cloudfield",
    "fullName": "Cithria of Cloudfield",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Elite",
      "Demacia"
    ],
    "energy": 2,
    "power": 0,
    "might": 1,
    "keywords": [],
    "rulesText": "When you play another unit, buff me.",
    "effectId": "ogn-139-298"
  },
  "ogn-141-298": {
    "id": "ogn-141-298",
    "name": "Kinkou Monk",
    "fullName": "Kinkou Monk",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Ionia"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When you play me, buff up to two other friendly units.",
    "effectId": "ogn-141-298"
  },
  "ogn-143-298": {
    "id": "ogn-143-298",
    "name": "Pirate's Haven",
    "fullName": "Pirate's Haven",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you ready a friendly unit, give it +1 Might this turn.",
    "effectId": "ogn-143-298"
  },
  "ogn-144-298": {
    "id": "ogn-144-298",
    "name": "Spoils of War",
    "fullName": "Spoils of War",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • If an enemy unit has died this turn, this costs 2 Energy less. • Draw 2.",
    "effectId": "ogn-144-298"
  },
  "ogn-146-298": {
    "id": "ogn-146-298",
    "name": "Wallop",
    "fullName": "Wallop",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • As you play this, you may spend a buff as an additional cost. If you do, ignore this spell's cost. • Ready a unit.",
    "effectId": "ogn-146-298"
  },
  "ogn-147-298": {
    "id": "ogn-147-298",
    "name": "Wildclaw Shaman",
    "fullName": "Wildclaw Shaman",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Freljord"
    ],
    "energy": 4,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, you may spend a buff to buff me and ready me.",
    "effectId": "ogn-147-298"
  },
  "ogn-148-298": {
    "id": "ogn-148-298",
    "name": "Anivia",
    "subtitle": "Primal",
    "fullName": "Anivia, Primal",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Bird",
      "Anivia",
      "Freljord"
    ],
    "energy": 7,
    "power": 2,
    "might": 8,
    "keywords": [],
    "rulesText": "When I attack, deal 3 to all enemy units here.",
    "effectId": "ogn-148-298"
  },
  "ogn-149-298": {
    "id": "ogn-149-298",
    "name": "Carnivorous Snapvine",
    "fullName": "Carnivorous Snapvine",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Shadow Isles"
    ],
    "energy": 5,
    "power": 2,
    "might": 6,
    "keywords": [],
    "rulesText": "When you play me, choose an enemy unit at a battlefield. We deal damage equal to our Mights to each other.",
    "effectId": "ogn-149-298"
  },
  "ogn-151-298": {
    "id": "ogn-151-298",
    "name": "Lee Sin",
    "subtitle": "Centered",
    "fullName": "Lee Sin, Centered",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Lee Sin",
      "Ionia"
    ],
    "energy": 6,
    "power": 0,
    "might": 6,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • Other buffed friendly units at my battlefield have +2 Might.",
    "effectId": "ogn-151-298"
  },
  "ogn-154-298": {
    "id": "ogn-154-298",
    "name": "Primal Strength",
    "fullName": "Primal Strength",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give a unit +7 Might this turn.",
    "effectId": "ogn-154-298"
  },
  "ogn-155-298": {
    "id": "ogn-155-298",
    "name": "Qiyana",
    "subtitle": "Victorious",
    "fullName": "Qiyana, Victorious",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Qiyana",
      "Ixtal"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • When I conquer, draw 1 or channel 1 rune exhausted.",
    "effectId": "ogn-155-298"
  },
  "ogn-158a-298": {
    "id": "ogn-158a-298",
    "name": "Volibear",
    "subtitle": "Imposing",
    "fullName": "Volibear, Imposing",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Volibear",
      "Freljord"
    ],
    "energy": 12,
    "power": 2,
    "might": 10,
    "keywords": [
      "Tank",
      "Shield"
    ],
    "shieldValue": 3,
    "rulesText": "Shield 3 • Tank • When an opponent moves to a battlefield other than mine, draw 1.",
    "effectId": "ogn-158a-298"
  },
  "ogn-159-298": {
    "id": "ogn-159-298",
    "name": "Warwick",
    "subtitle": "Hunter",
    "fullName": "Warwick, Hunter",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Dog",
      "Warwick",
      "Zaun"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "I enter ready. • When I attack, kill all damaged enemy units here.",
    "effectId": "ogn-159-298"
  },
  "ogn-162a-298": {
    "id": "ogn-162a-298",
    "name": "Miss Fortune",
    "subtitle": "Captain",
    "fullName": "Miss Fortune, Captain",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Pirate",
      "Miss Fortune",
      "Bilgewater"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Accelerate",
      "Ganking"
    ],
    "rulesText": "Accelerate • Ganking • The first time I move each turn, you may ready something else that's exhausted.",
    "effectId": "ogn-162a-298"
  },
  "ogn-163-298": {
    "id": "ogn-163-298",
    "name": "Seal of Strength",
    "fullName": "Seal of Strength",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-163-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-164a-298": {
    "id": "ogn-164a-298",
    "name": "Sett",
    "subtitle": "Brawler",
    "fullName": "Sett, Brawler",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Sett",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When I'm played and when I conquer, buff me. • Spend my buff: Give me +4 Might this turn.",
    "effectId": "ogn-164a-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": false
  },
  "ogn-166-298": {
    "id": "ogn-166-298",
    "name": "Chaos Rune",
    "fullName": "Chaos Rune",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Chaos Power.",
    "effectId": "ogn-166-298"
  },
  "ogn-167-298": {
    "id": "ogn-167-298",
    "name": "Ember Monk",
    "fullName": "Ember Monk",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Bandle City"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "When you play a card from Hidden, give me +2 Might this turn.",
    "effectId": "ogn-167-298"
  },
  "ogn-168-298": {
    "id": "ogn-168-298",
    "name": "Fight or Flight",
    "fullName": "Fight or Flight",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Move a unit from a battlefield to its base.",
    "effectId": "ogn-168-298"
  },
  "ogn-169-298": {
    "id": "ogn-169-298",
    "name": "Gust",
    "fullName": "Gust",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Return a unit at a battlefield with 3 Might or less to its owner's hand.",
    "effectId": "ogn-169-298"
  },
  "ogn-171-298": {
    "id": "ogn-171-298",
    "name": "Mystic Poro",
    "fullName": "Mystic Poro",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Poro"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Vision"
    ],
    "rulesText": "Vision",
    "effectId": "ogn-171-298"
  },
  "ogn-172-298": {
    "id": "ogn-172-298",
    "name": "Rebuke",
    "fullName": "Rebuke",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 2,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Return a unit at a battlefield to its owner's hand.",
    "effectId": "ogn-172-298"
  },
  "ogn-173-298": {
    "id": "ogn-173-298",
    "name": "Ride the Wind",
    "fullName": "Ride the Wind",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Move a friendly unit and ready it.",
    "effectId": "ogn-173-298"
  },
  "ogn-174-298": {
    "id": "ogn-174-298",
    "name": "Sai Scout",
    "fullName": "Sai Scout",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Shurima"
    ],
    "energy": 6,
    "power": 0,
    "might": 5,
    "keywords": [
      "Vision"
    ],
    "rulesText": "Vision • You may play me to an open battlefield.",
    "effectId": "ogn-174-298"
  },
  "ogn-175-298": {
    "id": "ogn-175-298",
    "name": "Shipyard Skulker",
    "fullName": "Shipyard Skulker",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "",
    "effectId": "ogn-175-298"
  },
  "ogn-176-298": {
    "id": "ogn-176-298",
    "name": "Sneaky Deckhand",
    "fullName": "Sneaky Deckhand",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "You may play me to an open battlefield.",
    "effectId": "ogn-176-298"
  },
  "ogn-178-298": {
    "id": "ogn-178-298",
    "name": "Undercover Agent",
    "fullName": "Undercover Agent",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Discard 2, then draw 2.",
    "effectId": "ogn-178-298"
  },
  "ogn-182-298": {
    "id": "ogn-182-298",
    "name": "Scrapheap",
    "fullName": "Scrapheap",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When this is played, discarded, or killed, draw 1.",
    "effectId": "ogn-182-298"
  },
  "ogn-183-298": {
    "id": "ogn-183-298",
    "name": "Stacked Deck",
    "fullName": "Stacked Deck",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Look at the top 3 cards of your Main Deck. Put 1 into your hand and recycle the rest.",
    "effectId": "ogn-183-298"
  },
  "ogn-184-298": {
    "id": "ogn-184-298",
    "name": "The Syren",
    "fullName": "The Syren",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Move a friendly unit at a battlefield to its base.",
    "effectId": "ogn-184-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-185-298": {
    "id": "ogn-185-298",
    "name": "Traveling Merchant",
    "fullName": "Traveling Merchant",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Bilgewater"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When I move, discard 1, then draw 1.",
    "effectId": "ogn-185-298"
  },
  "ogn-188-298": {
    "id": "ogn-188-298",
    "name": "Zaunite Bouncer",
    "fullName": "Zaunite Bouncer",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Zaun"
    ],
    "energy": 4,
    "power": 2,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play me, return another unit at a battlefield to its owner's hand.",
    "effectId": "ogn-188-298"
  },
  "ogn-189-298": {
    "id": "ogn-189-298",
    "name": "Kayn",
    "subtitle": "Unleashed",
    "fullName": "Kayn, Unleashed",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Kayn",
      "Ionia"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "Ganking • If I have moved twice this turn, I don't take damage.",
    "effectId": "ogn-189-298"
  },
  "ogn-190-298": {
    "id": "ogn-190-298",
    "name": "Kog'Maw",
    "subtitle": "Caustic",
    "fullName": "Kog'Maw, Caustic",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Kog'Maw",
      "The Void"
    ],
    "energy": 3,
    "power": 1,
    "might": 1,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Deal 4 to all units at my battlefield.",
    "effectId": "ogn-190-298"
  },
  "ogn-191-298": {
    "id": "ogn-191-298",
    "name": "Maddened Marauder",
    "fullName": "Maddened Marauder",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Pirate",
      "Bilgewater"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [
      "Tank"
    ],
    "rulesText": "Tank • When you play me, move a unit from a battlefield to its base.",
    "effectId": "ogn-191-298"
  },
  "ogn-193-298": {
    "id": "ogn-193-298",
    "name": "Miss Fortune",
    "subtitle": "Buccaneer",
    "fullName": "Miss Fortune, Buccaneer",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Pirate",
      "Miss Fortune",
      "Bilgewater"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "You may play me to an open battlefield. • Friendly units may be played to open battlefields.",
    "effectId": "ogn-193-298"
  },
  "ogn-197-298": {
    "id": "ogn-197-298",
    "name": "Teemo",
    "subtitle": "Scout",
    "fullName": "Teemo, Scout",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Yordle",
      "Teemo",
      "Bandle City"
    ],
    "energy": 2,
    "power": 0,
    "might": 1,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • When you play me, give me +3 Might this turn.",
    "effectId": "ogn-197-298"
  },
  "ogn-199-298": {
    "id": "ogn-199-298",
    "name": "Tideturner",
    "fullName": "Tideturner",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Bilgewater"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • When you play me, you may choose a unit you control at another location. Move me to its location and it to my original location.",
    "effectId": "ogn-199-298"
  },
  "ogn-202a-298": {
    "id": "ogn-202a-298",
    "name": "Jinx",
    "subtitle": "Rebel",
    "fullName": "Jinx, Rebel",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Jinx",
      "Zaun"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you discard one or more cards, ready me and give me +1 Might this turn.",
    "effectId": "ogn-202a-298"
  },
  "ogn-204-298": {
    "id": "ogn-204-298",
    "name": "Seal of Discord",
    "fullName": "Seal of Discord",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-204-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-205-298": {
    "id": "ogn-205-298",
    "name": "Yasuo",
    "subtitle": "Windrider",
    "fullName": "Yasuo, Windrider",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Yasuo",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "Ganking • The third time I move in a turn, you score 1 point.",
    "effectId": "ogn-205-298"
  },
  "ogn-206-298": {
    "id": "ogn-206-298",
    "name": "Back to Back",
    "fullName": "Back to Back",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give two friendly units each +2 Might this turn.",
    "effectId": "ogn-206-298"
  },
  "ogn-207-298": {
    "id": "ogn-207-298",
    "name": "Call to Glory",
    "fullName": "Call to Glory",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • As you play this, you may spend a buff as an additional cost. If you do, ignore this spell's cost. • Give a unit +3 Might this turn.",
    "effectId": "ogn-207-298"
  },
  "ogn-208-298": {
    "id": "ogn-208-298",
    "name": "Cruel Patron",
    "fullName": "Cruel Patron",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Noxus"
    ],
    "energy": 4,
    "power": 0,
    "might": 6,
    "keywords": [],
    "rulesText": "As an additional cost to play me, kill a friendly unit.",
    "effectId": "ogn-208-298"
  },
  "ogn-209-298": {
    "id": "ogn-209-298",
    "name": "Cull the Weak",
    "fullName": "Cull the Weak",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Each player kills one of their units.",
    "effectId": "ogn-209-298"
  },
  "ogn-210-298": {
    "id": "ogn-210-298",
    "name": "Daring Poro",
    "fullName": "Daring Poro",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Poro"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "Assault",
    "effectId": "ogn-210-298"
  },
  "ogn-211-298": {
    "id": "ogn-211-298",
    "name": "Faithful Manufactor",
    "fullName": "Faithful Manufactor",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Piltover"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play me, play a 1 Might Recruit unit token here.",
    "effectId": "ogn-211-298"
  },
  "ogn-212-298": {
    "id": "ogn-212-298",
    "name": "Forge of the Future",
    "fullName": "Forge of the Future",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play this, play a 1 Might Recruit unit token at your base. • Kill this: Recycle up to 4 cards from trashes.",
    "effectId": "ogn-212-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": false
  },
  "ogn-213-298": {
    "id": "ogn-213-298",
    "name": "Hidden Blade",
    "fullName": "Hidden Blade",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Kill a unit at a battlefield. Its controller draws 2.",
    "effectId": "ogn-213-298"
  },
  "ogn-214-298": {
    "id": "ogn-214-298",
    "name": "Order Rune",
    "fullName": "Order Rune",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Rune",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Add 1 Energy. Recycle to bottom of Rune Deck: Add 1 Order Power.",
    "effectId": "ogn-214-298"
  },
  "ogn-216-298": {
    "id": "ogn-216-298",
    "name": "Soaring Scout",
    "fullName": "Soaring Scout",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Bird",
      "Freljord"
    ],
    "energy": 2,
    "power": 0,
    "might": 1,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Channel 1 rune exhausted.",
    "effectId": "ogn-216-298"
  },
  "ogn-217-298": {
    "id": "ogn-217-298",
    "name": "Trifarian Gloryseeker",
    "fullName": "Trifarian Gloryseeker",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Trifarian",
      "Noxus"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Legion — When you play me, buff me.",
    "effectId": "ogn-217-298"
  },
  "ogn-218-298": {
    "id": "ogn-218-298",
    "name": "Vanguard Captain",
    "fullName": "Vanguard Captain",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Elite",
      "Demacia"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Legion — When you play me, play two 1 Might Recruit unit tokens here.",
    "effectId": "ogn-218-298"
  },
  "ogn-219-298": {
    "id": "ogn-219-298",
    "name": "Vanguard Sergeant",
    "fullName": "Vanguard Sergeant",
    "setCode": "ogn",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Elite",
      "Demacia"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "",
    "effectId": "ogn-219-298"
  },
  "ogn-220-298": {
    "id": "ogn-220-298",
    "name": "Facebreaker",
    "fullName": "Facebreaker",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Stun a friendly unit and an enemy unit at the same battlefield.",
    "effectId": "ogn-220-298"
  },
  "ogn-222-298": {
    "id": "ogn-222-298",
    "name": "Noxian Drummer",
    "fullName": "Noxian Drummer",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Trifarian",
      "Noxus"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When I move to a battlefield, play a 1 Might Recruit unit token here.",
    "effectId": "ogn-222-298"
  },
  "ogn-223-298": {
    "id": "ogn-223-298",
    "name": "Peak Guardian",
    "fullName": "Peak Guardian",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Mount Targon"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you play me, buff me. Then, if I am at a battlefield, buff all other friendly units there.",
    "effectId": "ogn-223-298"
  },
  "ogn-225-298": {
    "id": "ogn-225-298",
    "name": "Solari Chief",
    "fullName": "Solari Chief",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Mount Targon"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When you play me, choose an enemy unit. If it is stunned, kill it. Otherwise, stun it.",
    "effectId": "ogn-225-298"
  },
  "ogn-228-298": {
    "id": "ogn-228-298",
    "name": "Vanguard Helm",
    "fullName": "Vanguard Helm",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When a buffed friendly unit dies, buff another friendly unit.",
    "effectId": "ogn-228-298"
  },
  "ogn-229-298": {
    "id": "ogn-229-298",
    "name": "Vengeance",
    "fullName": "Vengeance",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 4,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Kill a unit.",
    "effectId": "ogn-229-298"
  },
  "ogn-232-298": {
    "id": "ogn-232-298",
    "name": "Fiora",
    "subtitle": "Victorious",
    "fullName": "Fiora, Victorious",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Fiora",
      "Demacia"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "While I'm Mighty, I have Deflect, Ganking, and Shield.",
    "effectId": "ogn-232-298"
  },
  "ogn-233-298": {
    "id": "ogn-233-298",
    "name": "Grand Strategem",
    "fullName": "Grand Strategem",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 6,
    "power": 3,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give friendly units +5 Might this turn.",
    "effectId": "ogn-233-298"
  },
  "ogn-234-298": {
    "id": "ogn-234-298",
    "name": "Harnessed Dragon",
    "fullName": "Harnessed Dragon",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Dragon",
      "Demacia"
    ],
    "energy": 8,
    "power": 2,
    "might": 6,
    "keywords": [],
    "rulesText": "When you play me, kill an enemy unit.",
    "effectId": "ogn-234-298"
  },
  "ogn-236-298": {
    "id": "ogn-236-298",
    "name": "Karthus",
    "subtitle": "Eternal",
    "fullName": "Karthus, Eternal",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Spirit",
      "Karthus",
      "Shadow Isles"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "Your Deathknell effects trigger an additional time.",
    "effectId": "ogn-236-298"
  },
  "ogn-238a-298": {
    "id": "ogn-238a-298",
    "name": "Leona",
    "subtitle": "Determined",
    "fullName": "Leona, Determined",
    "setCode": "ogn",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Leona",
      "Mount Targon"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • When I attack, stun an enemy unit here.",
    "effectId": "ogn-238a-298"
  },
  "ogn-239-298": {
    "id": "ogn-239-298",
    "name": "Machine Evangel",
    "fullName": "Machine Evangel",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Piltover"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Play three 1 Might Recruit unit tokens into your base.",
    "effectId": "ogn-239-298"
  },
  "ogn-240-298": {
    "id": "ogn-240-298",
    "name": "Sett",
    "subtitle": "Kingpin",
    "fullName": "Sett, Kingpin",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Sett",
      "Ionia"
    ],
    "energy": 4,
    "power": 1,
    "might": 5,
    "keywords": [
      "Tank"
    ],
    "rulesText": "Tank • I get +1 Might for each buffed friendly unit at my battlefield.",
    "effectId": "ogn-240-298"
  },
  "ogn-241-298": {
    "id": "ogn-241-298",
    "name": "Shen",
    "subtitle": "Kinkou",
    "fullName": "Shen, Kinkou",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Shen",
      "Ionia"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Reaction",
      "Tank",
      "Shield"
    ],
    "shieldValue": 2,
    "rulesText": "Reaction • Shield 2 • Tank",
    "effectId": "ogn-241-298"
  },
  "ogn-243-298": {
    "id": "ogn-243-298",
    "name": "Darius",
    "subtitle": "Executioner",
    "fullName": "Darius, Executioner",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Trifarian",
      "Darius",
      "Noxus"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Legion — When you play me, ready me. • Other friendly units have +1 Might here.",
    "effectId": "ogn-243-298"
  },
  "ogn-245-298": {
    "id": "ogn-245-298",
    "name": "Seal of Unity",
    "fullName": "Seal of Unity",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 0,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Domain Power .",
    "effectId": "ogn-245-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-246-298": {
    "id": "ogn-246-298",
    "name": "Viktor",
    "subtitle": "Leader",
    "fullName": "Viktor, Leader",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Viktor",
      "Zaun"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When another non-Recruit unit you control dies, play a 1 Might Recruit unit token into your base.",
    "effectId": "ogn-246-298"
  },
  "ogn-247-298": {
    "id": "ogn-247-298",
    "name": "Daughter of the Void",
    "fullName": "Daughter of the Void",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Kai'Sa"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Power . Use only to play spells.",
    "effectId": "ogn-247-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-248-298": {
    "id": "ogn-248-298",
    "name": "Icathian Rain",
    "subtitle": "Kai'Sa",
    "fullName": "Icathian Rain, Kai'Sa",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Kai'Sa"
    ],
    "energy": 7,
    "power": 3,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 2 to a unit. • Deal 2 to a unit. • Deal 2 to a unit. • Deal 2 to a unit. • Deal 2 to a unit. • Deal 2 to a unit.",
    "effectId": "ogn-248-298"
  },
  "ogn-249-298": {
    "id": "ogn-249-298",
    "name": "Relentless Storm",
    "fullName": "Relentless Storm",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Volibear"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a Mighty unit, you may exhaust me to channel 1 rune exhausted.",
    "effectId": "ogn-249-298"
  },
  "ogn-250-298": {
    "id": "ogn-250-298",
    "name": "Stormbringer",
    "subtitle": "Volibear",
    "fullName": "Stormbringer, Volibear",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Volibear"
    ],
    "energy": 6,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Choose a friendly unit in your base. Deal damage equal to its Might to all enemy units at a battlefield, then move your unit there.",
    "effectId": "ogn-250-298"
  },
  "ogn-251-298": {
    "id": "ogn-251-298",
    "name": "Loose Cannon",
    "fullName": "Loose Cannon",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Jinx"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At start of your Beginning Phase, draw 1 if you have one or fewer cards in your hand.",
    "effectId": "ogn-251-298"
  },
  "ogn-252-298": {
    "id": "ogn-252-298",
    "name": "Super Mega Death Rocket!",
    "subtitle": "Jinx",
    "fullName": "Super Mega Death Rocket!, Jinx",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Jinx"
    ],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 5 to a unit. • When you conquer, you may discard 1 to return this from your trash to your hand.",
    "effectId": "ogn-252-298"
  },
  "ogn-253-298": {
    "id": "ogn-253-298",
    "name": "Hand of Noxus",
    "fullName": "Hand of Noxus",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Darius"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Legion"
    ],
    "rulesText": "Exhaust: Reaction, Legion — Add 1 Energy .",
    "effectId": "ogn-253-298",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-254-298": {
    "id": "ogn-254-298",
    "name": "Noxian Guillotine",
    "subtitle": "Darius",
    "fullName": "Noxian Guillotine, Darius",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Darius"
    ],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action",
      "Legion"
    ],
    "rulesText": "Action • Choose a unit. Kill it the next time it takes damage this turn. • Legion — Kill it now instead.",
    "effectId": "ogn-254-298"
  },
  "ogn-255-298": {
    "id": "ogn-255-298",
    "name": "Nine-Tailed Fox",
    "fullName": "Nine-Tailed Fox",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ahri"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When an enemy unit attacks a battlefield you control, give it -1 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-255-298"
  },
  "ogn-256-298": {
    "id": "ogn-256-298",
    "name": "Fox-Fire",
    "subtitle": "Ahri",
    "fullName": "Fox-Fire, Ahri",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ahri"
    ],
    "energy": 3,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Hidden"
    ],
    "rulesText": "Hidden • Action • Kill any number of units at a battlefield with total Might 4 or less.",
    "effectId": "ogn-256-298"
  },
  "ogn-257-298": {
    "id": "ogn-257-298",
    "name": "Blind Monk",
    "fullName": "Blind Monk",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Lee Sin"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Buff a friendly unit.",
    "effectId": "ogn-257-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-258-298": {
    "id": "ogn-258-298",
    "name": "Dragon's Rage",
    "subtitle": "Lee Sin",
    "fullName": "Dragon's Rage, Lee Sin",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Lee Sin"
    ],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Move an enemy unit. Then do this: Choose another enemy unit at its destination. They deal damage equal to their Mights to each other.",
    "effectId": "ogn-258-298"
  },
  "ogn-259-298": {
    "id": "ogn-259-298",
    "name": "Unforgiven",
    "fullName": "Unforgiven",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Yasuo"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "2 Energy , Exhaust: Move a friendly unit to or from its base.",
    "effectId": "ogn-259-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 2,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-260-298": {
    "id": "ogn-260-298",
    "name": "Last Breath",
    "subtitle": "Yasuo",
    "fullName": "Last Breath, Yasuo",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Yasuo"
    ],
    "energy": 3,
    "power": 2,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Ready a friendly unit. It deals damage equal to its Might to an enemy unit at a battlefield.",
    "effectId": "ogn-260-298"
  },
  "ogn-261-298": {
    "id": "ogn-261-298",
    "name": "Radiant Dawn",
    "fullName": "Radiant Dawn",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Leona"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you stun one or more enemy units, buff a friendly unit.",
    "effectId": "ogn-261-298"
  },
  "ogn-262-298": {
    "id": "ogn-262-298",
    "name": "Zenith Blade",
    "subtitle": "Leona",
    "fullName": "Zenith Blade, Leona",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Leona"
    ],
    "energy": 3,
    "power": 2,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Stun an enemy unit at a battlefield. You may move a friendly unit to that enemy unit's battlefield.",
    "effectId": "ogn-262-298"
  },
  "ogn-263-298": {
    "id": "ogn-263-298",
    "name": "Swift Scout",
    "fullName": "Swift Scout",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Teemo"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "You may pay 1 Energy to hide a card with Hidden instead of 1 Power . • 1 Energy , Exhaust: Put a Teemo unit you own into your hand from your Champion Zone or the board.",
    "effectId": "ogn-263-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-264-298": {
    "id": "ogn-264-298",
    "name": "Guerilla Warfare",
    "subtitle": "Teemo",
    "fullName": "Guerilla Warfare, Teemo",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Teemo"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Return up to two cards with Hidden from your trash to your hand. You can hide ignoring costs this turn.",
    "effectId": "ogn-264-298"
  },
  "ogn-265-298": {
    "id": "ogn-265-298",
    "name": "Herald of the Arcane",
    "fullName": "Herald of the Arcane",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Viktor"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Play a 1 Might Recruit unit token.",
    "effectId": "ogn-265-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-266-298": {
    "id": "ogn-266-298",
    "name": "Siphon Power",
    "subtitle": "Viktor",
    "fullName": "Siphon Power, Viktor",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Viktor"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Choose a battlefield. Give friendly units there +1 Might this turn and enemy units there -1 Might this turn, to a minimum of 1 Might.",
    "effectId": "ogn-266-298"
  },
  "ogn-267-298": {
    "id": "ogn-267-298",
    "name": "Bounty Hunter",
    "fullName": "Bounty Hunter",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Miss Fortune"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Give a unit Ganking this turn.",
    "effectId": "ogn-267-298",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogn-268-298": {
    "id": "ogn-268-298",
    "name": "Bullet Time",
    "subtitle": "Miss Fortune",
    "fullName": "Bullet Time, Miss Fortune",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Miss Fortune"
    ],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Pay any amount of 1 Power to deal that much damage to all enemy units at a battlefield.",
    "effectId": "ogn-268-298"
  },
  "ogn-269-298": {
    "id": "ogn-269-298",
    "name": "The Boss",
    "fullName": "The Boss",
    "setCode": "ogn",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Sett"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "If a buffed unit you control would die, you may pay 1 Power , exhaust me, and spend its buff to heal it, exhaust it, and recall it instead. • When you conquer, ready me.",
    "effectId": "ogn-269-298"
  },
  "ogn-270-298": {
    "id": "ogn-270-298",
    "name": "Showstopper",
    "subtitle": "Sett",
    "fullName": "Showstopper, Sett",
    "setCode": "ogn",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Sett"
    ],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Buff a friendly unit in your base, then move it to a battlefield.",
    "effectId": "ogn-270-298"
  },
  "ogn-275-298": {
    "id": "ogn-275-298",
    "name": "Altar to Unity",
    "fullName": "Altar to Unity",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, play a 1 Might Recruit unit token in your base.",
    "effectId": "ogn-275-298"
  },
  "ogn-276-298": {
    "id": "ogn-276-298",
    "name": "Aspirant's Climb",
    "fullName": "Aspirant's Climb",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Increase the points needed to win the game by 1.",
    "effectId": "ogn-276-298"
  },
  "ogn-277-298": {
    "id": "ogn-277-298",
    "name": "Back-Alley Bar",
    "fullName": "Back-Alley Bar",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When a unit moves from here, give it +1 Might this turn.",
    "effectId": "ogn-277-298"
  },
  "ogn-278-298": {
    "id": "ogn-278-298",
    "name": "Bandle Tree",
    "fullName": "Bandle Tree",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "You may hide an additional card here.",
    "effectId": "ogn-278-298"
  },
  "ogn-279-298": {
    "id": "ogn-279-298",
    "name": "Fortified Position",
    "fullName": "Fortified Position",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you defend here, choose a unit. It gains Shield 2 this combat.",
    "effectId": "ogn-279-298"
  },
  "ogn-280-298": {
    "id": "ogn-280-298",
    "name": "Grove of the God-Willow",
    "fullName": "Grove of the God-Willow",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, draw 1.",
    "effectId": "ogn-280-298"
  },
  "ogn-281-298": {
    "id": "ogn-281-298",
    "name": "Hallowed Tomb",
    "fullName": "Hallowed Tomb",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, you may return your Chosen Champion from your trash to your Champion Zone if it is empty.",
    "effectId": "ogn-281-298"
  },
  "ogn-282-298": {
    "id": "ogn-282-298",
    "name": "Monastery of Hirana",
    "fullName": "Monastery of Hirana",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, you may spend a buff to draw 1.",
    "effectId": "ogn-282-298"
  },
  "ogn-283-298": {
    "id": "ogn-283-298",
    "name": "Navori Fighting Pit",
    "fullName": "Navori Fighting Pit",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, buff a unit here.",
    "effectId": "ogn-283-298"
  },
  "ogn-284-298": {
    "id": "ogn-284-298",
    "name": "Obelisk of Power",
    "fullName": "Obelisk of Power",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At the start of each player's first Beginning Phase, that player channels 1 rune.",
    "effectId": "ogn-284-298"
  },
  "ogn-285-298": {
    "id": "ogn-285-298",
    "name": "Reaver's Row",
    "fullName": "Reaver's Row",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you defend here, you may move a friendly unit here to base.",
    "effectId": "ogn-285-298"
  },
  "ogn-286-298": {
    "id": "ogn-286-298",
    "name": "Reckoner's Arena",
    "fullName": "Reckoner's Arena",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, activate the conquer effects of units here.",
    "effectId": "ogn-286-298"
  },
  "ogn-288-298": {
    "id": "ogn-288-298",
    "name": "Startipped Peak",
    "fullName": "Startipped Peak",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, you may channel 1 rune exhausted.",
    "effectId": "ogn-288-298"
  },
  "ogn-289-298": {
    "id": "ogn-289-298",
    "name": "Targon's Peak",
    "fullName": "Targon's Peak",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, ready up to 2 runes at the end of this turn.",
    "effectId": "ogn-289-298"
  },
  "ogn-290-298": {
    "id": "ogn-290-298",
    "name": "The Arena's Greatest",
    "fullName": "The Arena's Greatest",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At the start of each player's first Beginning Phase, that player gains 1 point.",
    "effectId": "ogn-290-298"
  },
  "ogn-291-298": {
    "id": "ogn-291-298",
    "name": "The Candlelit Sanctum",
    "fullName": "The Candlelit Sanctum",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, look at the top two cards of your Main Deck. You may recycle one or both of them. Put those you don't back in any order.",
    "effectId": "ogn-291-298"
  },
  "ogn-292-298": {
    "id": "ogn-292-298",
    "name": "The Dreaming Tree",
    "fullName": "The Dreaming Tree",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When a player chooses a friendly unit here with a spell for the first time each turn, they draw 1.",
    "effectId": "ogn-292-298"
  },
  "ogn-293-298": {
    "id": "ogn-293-298",
    "name": "The Grand Plaza",
    "fullName": "The Grand Plaza",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, if you have 7+ units here, you win the game.",
    "effectId": "ogn-293-298"
  },
  "ogn-294-298": {
    "id": "ogn-294-298",
    "name": "Trifarian War Camp",
    "fullName": "Trifarian War Camp",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units here have +1 Might.",
    "effectId": "ogn-294-298"
  },
  "ogn-295-298": {
    "id": "ogn-295-298",
    "name": "Vilemaw's Lair",
    "fullName": "Vilemaw's Lair",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units can't move from here to base.",
    "effectId": "ogn-295-298"
  },
  "ogn-296-298": {
    "id": "ogn-296-298",
    "name": "Void Gate",
    "fullName": "Void Gate",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Spells and abilities deal 1 Bonus Damage to units here.",
    "effectId": "ogn-296-298"
  },
  "ogn-297-298": {
    "id": "ogn-297-298",
    "name": "Windswept Hillock",
    "fullName": "Windswept Hillock",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units here have Ganking.",
    "effectId": "ogn-297-298"
  },
  "ogn-298-298": {
    "id": "ogn-298-298",
    "name": "Zaun Warrens",
    "fullName": "Zaun Warrens",
    "setCode": "ogn",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, discard 1, then draw 1.",
    "effectId": "ogn-298-298"
  },
  "ogs-001-024": {
    "id": "ogs-001-024",
    "name": "Annie",
    "subtitle": "Fiery",
    "fullName": "Annie, Fiery",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Annie",
      "Noxus"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "Your spells and abilities deal 1 Bonus Damage.",
    "effectId": "ogs-001-024"
  },
  "ogs-002-024": {
    "id": "ogs-002-024",
    "name": "Firestorm",
    "fullName": "Firestorm",
    "setCode": "ogs",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 6,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 3 to all enemy units at a battlefield.",
    "effectId": "ogs-002-024"
  },
  "ogs-003-024": {
    "id": "ogs-003-024",
    "name": "Incinerate",
    "fullName": "Incinerate",
    "setCode": "ogs",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 2 to a unit at a battlefield.",
    "effectId": "ogs-003-024"
  },
  "ogs-004-024": {
    "id": "ogs-004-024",
    "name": "Master Yi",
    "subtitle": "Meditative",
    "fullName": "Master Yi, Meditative",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Master Yi",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "While you have 8+ runes, I have +4 Might.",
    "effectId": "ogs-004-024"
  },
  "ogs-005-024": {
    "id": "ogs-005-024",
    "name": "Zephyr Sage",
    "fullName": "Zephyr Sage",
    "setCode": "ogs",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ionia",
      "Bird"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield",
    "effectId": "ogs-005-024"
  },
  "ogs-006-024": {
    "id": "ogs-006-024",
    "name": "Lux",
    "subtitle": "Illuminated",
    "fullName": "Lux, Illuminated",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Lux",
      "Demacia"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you play a spell that costs 5 Energy or more, give me +3 Might this turn.",
    "effectId": "ogs-006-024"
  },
  "ogs-007-024": {
    "id": "ogs-007-024",
    "name": "Garen",
    "subtitle": "Rugged",
    "fullName": "Garen, Rugged",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Elite",
      "Garen",
      "Demacia"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 2,
    "rulesText": "Assault 2, Shield 2",
    "effectId": "ogs-007-024"
  },
  "ogs-008-024": {
    "id": "ogs-008-024",
    "name": "Gentlemen's Duel",
    "fullName": "Gentlemen's Duel",
    "setCode": "ogs",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 6,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give a friendly unit +3 Might this turn. Then choose an enemy unit. They deal damage equal to their Mights to each other.",
    "effectId": "ogs-008-024"
  },
  "ogs-009-024": {
    "id": "ogs-009-024",
    "name": "Master Yi",
    "subtitle": "Honed",
    "fullName": "Master Yi, Honed",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Master Yi",
      "Ionia"
    ],
    "energy": 7,
    "power": 1,
    "might": 6,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "Ganking • I enter ready.",
    "effectId": "ogs-009-024"
  },
  "ogs-010-024": {
    "id": "ogs-010-024",
    "name": "Annie",
    "subtitle": "Stubborn",
    "fullName": "Annie, Stubborn",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Annie",
      "Noxus"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, return a spell from your trash to your hand.",
    "effectId": "ogs-010-024"
  },
  "ogs-011-024": {
    "id": "ogs-011-024",
    "name": "Flash",
    "fullName": "Flash",
    "setCode": "ogs",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Move up to 2 friendly units to base.",
    "effectId": "ogs-011-024"
  },
  "ogs-012-024": {
    "id": "ogs-012-024",
    "name": "Blast of Power",
    "fullName": "Blast of Power",
    "setCode": "ogs",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 6,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Kill a unit at a battlefield.",
    "effectId": "ogs-012-024"
  },
  "ogs-013-024": {
    "id": "ogs-013-024",
    "name": "Garen",
    "subtitle": "Commander",
    "fullName": "Garen, Commander",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Elite",
      "Garen",
      "Demacia"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "Other friendly units have +1 Might here.",
    "effectId": "ogs-013-024"
  },
  "ogs-014-024": {
    "id": "ogs-014-024",
    "name": "Lux",
    "subtitle": "Crownguard",
    "fullName": "Lux, Crownguard",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Lux",
      "Demacia"
    ],
    "energy": 4,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 2 Energy . Use only to play spells.",
    "effectId": "ogs-014-024",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ogs-015-024": {
    "id": "ogs-015-024",
    "name": "Recruit the Vanguard",
    "fullName": "Recruit the Vanguard",
    "setCode": "ogs",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 6,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Play four 1 Might Recruit unit tokens.",
    "effectId": "ogs-015-024"
  },
  "ogs-016-024": {
    "id": "ogs-016-024",
    "name": "Vanguard Attendant",
    "fullName": "Vanguard Attendant",
    "setCode": "ogs",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Elite",
      "Demacia"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "I enter ready.",
    "effectId": "ogs-016-024"
  },
  "ogs-017-024": {
    "id": "ogs-017-024",
    "name": "Dark Child",
    "subtitle": "Starter",
    "fullName": "Dark Child, Starter",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Annie"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At the end of your turn, ready up to 2 runes.",
    "effectId": "ogs-017-024"
  },
  "ogs-018-024": {
    "id": "ogs-018-024",
    "name": "Tibbers",
    "subtitle": "Annie",
    "fullName": "Tibbers, Annie",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Annie"
    ],
    "energy": 8,
    "power": 2,
    "might": 7,
    "keywords": [],
    "rulesText": "When you play me, deal 3 to all units at battlefields.",
    "effectId": "ogs-018-024"
  },
  "ogs-019-024": {
    "id": "ogs-019-024",
    "name": "Wuju Bladesman",
    "subtitle": "Starter",
    "fullName": "Wuju Bladesman, Starter",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Master Yi"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "While a friendly unit defends alone, it gets +2 Might.",
    "effectId": "ogs-019-024"
  },
  "ogs-020-024": {
    "id": "ogs-020-024",
    "name": "Highlander",
    "subtitle": "Yi",
    "fullName": "Highlander, Yi",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Master Yi"
    ],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Choose a friendly unit. The next time it would die this turn, heal it, exhaust it, and recall it instead.",
    "effectId": "ogs-020-024"
  },
  "ogs-021-024": {
    "id": "ogs-021-024",
    "name": "Lady of Luminosity",
    "subtitle": "Starter",
    "fullName": "Lady of Luminosity, Starter",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Lux"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a spell that costs 5 Energy or more, draw 1.",
    "effectId": "ogs-021-024"
  },
  "ogs-022-024": {
    "id": "ogs-022-024",
    "name": "Final Spark",
    "subtitle": "Lux",
    "fullName": "Final Spark, Lux",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Lux"
    ],
    "energy": 8,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Deal 8 to a unit.",
    "effectId": "ogs-022-024"
  },
  "ogs-023-024": {
    "id": "ogs-023-024",
    "name": "Might of Demacia",
    "subtitle": "Starter",
    "fullName": "Might of Demacia, Starter",
    "setCode": "ogs",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Garen"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer, if you have 4+ units at that battlefield, draw 2.",
    "effectId": "ogs-023-024"
  },
  "ogs-024-024": {
    "id": "ogs-024-024",
    "name": "Decisive Strike",
    "subtitle": "Garen",
    "fullName": "Decisive Strike, Garen",
    "setCode": "ogs",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Garen"
    ],
    "energy": 5,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give friendly units +2 Might this turn.",
    "effectId": "ogs-024-024"
  },
  "rad-020a-167": {
    "id": "rad-020a-167",
    "name": "Mordekaiser",
    "subtitle": "Twice Slain",
    "fullName": "Mordekaiser, Twice Slain",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Noxus",
      "Mordekaiser"
    ],
    "energy": 7,
    "power": 1,
    "might": 5,
    "keywords": [
      "Accelerate",
      "Assault"
    ],
    "assaultValue": 3,
    "rulesText": "Accelerate • Assault 3 • Once each turn, if I would die, you may kill a friendly unit to heal me, exhaust me, and recall me instead.",
    "effectId": "rad-020a-167"
  },
  "rad-021-167": {
    "id": "rad-021-167",
    "name": "Ekko",
    "subtitle": "Revolutionary",
    "fullName": "Ekko, Revolutionary",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Ekko",
      "Zaun"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "I enter ready. • Assault • Action— Discard 1, 1 Energy, 1 Domain Power : Banish me, then play me to your base, ignoring my cost.",
    "effectId": "rad-021-167",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 1,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "rad-023a-167": {
    "id": "rad-023a-167",
    "name": "Ziggs",
    "subtitle": "Short-Fused",
    "fullName": "Ziggs, Short-Fused",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Bandle City",
      "Ziggs"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you play me, play a Bomb gear token to a battlefield. • Abilities of friendly gear deal 1 Bonus Damage.",
    "effectId": "rad-023a-167"
  },
  "rad-042-167": {
    "id": "rad-042-167",
    "name": "Orianna",
    "subtitle": "Exquisite",
    "fullName": "Orianna, Exquisite",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Piltover",
      "Orianna"
    ],
    "energy": 3,
    "power": 0,
    "might": 4,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • I don't deal combat damage unless there's a friendly gear here.",
    "effectId": "rad-042-167"
  },
  "rad-043a-167": {
    "id": "rad-043a-167",
    "name": "Riven",
    "subtitle": "Broken Blade",
    "fullName": "Riven, Broken Blade",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Riven"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "When I become exhausted, choose one that hasn't been chosen this turn — • - Buff me. • - Spend my buff to Stun an enemy unit. • - Spend my buff to ready me.",
    "effectId": "rad-043a-167"
  },
  "rad-045-167": {
    "id": "rad-045-167",
    "name": "K'Sante",
    "subtitle": "Dauntless",
    "fullName": "K'Sante, Dauntless",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Shurima",
      "K'Sante"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • When I attack or defend, double the Shield of a unit you control here this turn.",
    "effectId": "rad-045-167"
  },
  "rad-061-167": {
    "id": "rad-061-167",
    "name": "Ekko",
    "subtitle": "Ingenious",
    "fullName": "Ekko, Ingenious",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ekko",
      "Zaun"
    ],
    "energy": 3,
    "power": 0,
    "might": 4,
    "keywords": [
      "Ganking"
    ],
    "rulesText": "As an additional cost to play me, return a friendly unit to its owner's hand. • Ganking",
    "effectId": "rad-061-167"
  },
  "rad-065-167": {
    "id": "rad-065-167",
    "name": "Seraphine",
    "subtitle": "Inspiring",
    "fullName": "Seraphine, Inspiring",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "disarmValue": 2,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Piltover",
      "Seraphine"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [
      "Disarm"
    ],
    "rulesText": "Disarm 2 • Once each turn, when you exhaust three or more friendly units at the same time, you may draw 1.",
    "effectId": "rad-065-167"
  },
  "rad-068a-167": {
    "id": "rad-068a-167",
    "name": "Orianna",
    "subtitle": "Mechanical Marvel",
    "fullName": "Orianna, Mechanical Marvel",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Piltover",
      "Orianna"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [],
    "rulesText": "Once each turn, while I'm at a battlefield, you may pay 1 Energy, 1 Power less to play a gear.",
    "effectId": "rad-068a-167"
  },
  "rad-086-167": {
    "id": "rad-086-167",
    "name": "K'Sante",
    "subtitle": "Courageous",
    "fullName": "K'Sante, Courageous",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Shurima",
      "K'Sante"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [
      "Accelerate",
      "Shield"
    ],
    "shieldValue": 2,
    "rulesText": "Accelerate • Shield 2 • When I hold, channel 1 rune.",
    "effectId": "rad-086-167"
  },
  "rad-090a-167": {
    "id": "rad-090a-167",
    "name": "Evelynn",
    "subtitle": "Consuming",
    "fullName": "Evelynn, Consuming",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Evelynn"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Ambush"
    ],
    "rulesText": "Ambush • When you play a card from face down, ready me and give me +1 Might this turn.",
    "effectId": "rad-090a-167"
  },
  "rad-091-167": {
    "id": "rad-091-167",
    "name": "Jarvan IV",
    "subtitle": "Martial Paragon",
    "fullName": "Jarvan IV, Martial Paragon",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Demacia",
      "Jarvan IV"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "Your gear with Deploy have Action. • When I conquer, if there is a friendly gear with Deploy here, channel 1 rune exhausted.",
    "effectId": "rad-091-167"
  },
  "rad-112-167": {
    "id": "rad-112-167",
    "name": "Ziggs",
    "subtitle": "Explosive",
    "fullName": "Ziggs, Explosive",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Bandle City",
      "Ziggs"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Play a Bomb gear token to a battlefield. • When I defend, you may kill a friendly gear to give me +2 Might this turn.",
    "effectId": "rad-112-167",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "rad-114-167": {
    "id": "rad-114-167",
    "name": "Riven",
    "subtitle": "Deserter",
    "fullName": "Riven, Deserter",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Riven"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When another friendly unit becomes exhausted, give me +1 Might this turn. • Exhaust a friendly unit: Ready a unit. Use this ability only once each turn.",
    "effectId": "rad-114-167",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": false
  },
  "rad-133-167": {
    "id": "rad-133-167",
    "name": "Jarvan IV",
    "subtitle": "Royal Heir",
    "fullName": "Jarvan IV, Royal Heir",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Demacia",
      "Jarvan IV"
    ],
    "energy": 7,
    "power": 1,
    "might": 7,
    "keywords": [
      "Tank",
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "Assault • Tank • When I attack, you may move a unit you control to my battlefield.",
    "effectId": "rad-133-167"
  },
  "rad-137-167": {
    "id": "rad-137-167",
    "name": "Mordekaiser",
    "subtitle": "Dominating",
    "fullName": "Mordekaiser, Dominating",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Noxus",
      "Mordekaiser"
    ],
    "energy": 9,
    "power": 2,
    "might": 8,
    "keywords": [],
    "rulesText": "When you play me or when I attack, you may discard 1 to kill a unit or gear.",
    "effectId": "rad-137-167"
  },
  "rad-139-167": {
    "id": "rad-139-167",
    "name": "Boy Who Shattered Time",
    "fullName": "Boy Who Shattered Time",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "empowerCostEnergy": 1,
    "empowerCostPower": 0,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Ekko"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower — 1 Energy , Exhaust • Disempower me, Exhaust: Reduce the cost of the next unit you play this turn by 2 Energy, 1 Power and give it \"Kill me at end of turn.\"",
    "effectId": "rad-139-167",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "rad-140-167": {
    "id": "rad-140-167",
    "name": "Chronobreak",
    "fullName": "Chronobreak",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Ekko"
    ],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "As an additional cost to play this, pay any amount of Power. • Banish that many units you control, then for each, its owner plays that unit back to the same location or to their base, ignoring its cost.",
    "effectId": "rad-140-167"
  },
  "rad-141-167": {
    "id": "rad-141-167",
    "name": "Hexplosives Expert",
    "fullName": "Hexplosives Expert",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Yordle",
      "Ziggs"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy, 1 Power , Exhaust: Play a Bomb gear token to a battlefield.",
    "effectId": "rad-141-167",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 1,
    "activatedExhausts": true
  },
  "rad-142-167": {
    "id": "rad-142-167",
    "name": "Hexplosive Minefield",
    "fullName": "Hexplosive Minefield",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Ziggs"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Kill any number of friendly Bomb tokens. At end of turn, play that many Bomb tokens to a single battlefield.",
    "effectId": "rad-142-167"
  },
  "rad-143-167": {
    "id": "rad-143-167",
    "name": "Iron Revenant",
    "fullName": "Iron Revenant",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Mordekaiser"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Reaction— Banish a unit or gear from your trash, Exhaust: Add 1 Power . Spend this Power only to play units or gear.",
    "effectId": "rad-143-167",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "rad-144-167": {
    "id": "rad-144-167",
    "name": "Realm of Death",
    "fullName": "Realm of Death",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Mordekaiser"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Give an enemy unit -2 Might this turn and a friendly unit +2 Might this turn. They deal damage equal to their Mights to each other.",
    "effectId": "rad-144-167"
  },
  "rad-145-167": {
    "id": "rad-145-167",
    "name": "Lady of Clockwork",
    "fullName": "Lady of Clockwork",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Orianna"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "At the start of your Main Phase, you may pay 1 Energy to choose a friendly gear. It becomes a unit gear with Might equal to its Energy cost until you choose another gear with me.",
    "effectId": "rad-145-167"
  },
  "rad-146-167": {
    "id": "rad-146-167",
    "name": "The Ball",
    "fullName": "The Ball",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isDeploy": true,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Device",
      "Orianna"
    ],
    "energy": 5,
    "power": 1,
    "might": 0,
    "keywords": [
      "Ganking",
      "Deploy"
    ],
    "rulesText": "Deploy • Ganking • When you play or move this, choose one — • - Draw 1. • - Deal 2 to enemy units here.",
    "effectId": "rad-146-167"
  },
  "rad-147-167": {
    "id": "rad-147-167",
    "name": "Pride of Nazumah",
    "fullName": "Pride of Nazumah",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "K'Sante"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Give a friendly unit \"I have Assault equal to my Shield\" this turn.",
    "effectId": "rad-147-167",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "rad-148-167": {
    "id": "rad-148-167",
    "name": "Ntofo Strikes",
    "fullName": "Ntofo Strikes",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "K'Sante"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give a friendly unit Shield 2 this turn, then deal damage equal to its Shield to an enemy unit.",
    "effectId": "rad-148-167"
  },
  "rad-149-167": {
    "id": "rad-149-167",
    "name": "The Exile",
    "fullName": "The Exile",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Riven"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units you play to battlefields you control enter ready.",
    "effectId": "rad-149-167"
  },
  "rad-150-167": {
    "id": "rad-150-167",
    "name": "Blade of the Exile",
    "fullName": "Blade of the Exile",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Equipment",
      "Riven"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip — 1 Power or exhaust a friendly unit.",
    "effectId": "rad-150-167"
  },
  "rad-151-167": {
    "id": "rad-151-167",
    "name": "Starry-Eyed Songstress",
    "fullName": "Starry-Eyed Songstress",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Seraphine"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "As an additional cost to play a spell, you may exhaust me and three friendly units to reduce the cost of that spell by 2 Energy .",
    "effectId": "rad-151-167"
  },
  "rad-152-167": {
    "id": "rad-152-167",
    "name": "Encore",
    "fullName": "Encore",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Seraphine"
    ],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Choose two — • - Deal 2 to a unit. • - Play two 1 Might Recruit unit tokens. • - Give up to two units each +1 Might this turn. • - Look at the top 2 cards of your Main Deck, draw 1 and recycle the other.",
    "effectId": "rad-152-167"
  },
  "rad-153-167": {
    "id": "rad-153-167",
    "name": "Agony's Embrace",
    "fullName": "Agony's Embrace",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Evelynn"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Once each turn, when you play a card from face down, draw 1. Then, if it's not your turn, discard 1.",
    "effectId": "rad-153-167"
  },
  "rad-154-167": {
    "id": "rad-154-167",
    "name": "Last Caress",
    "fullName": "Last Caress",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Evelynn"
    ],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • The next unit you play this turn, even from face down, can be played to any battlefield. When you play it, Buff it.",
    "effectId": "rad-154-167"
  },
  "rad-155-167": {
    "id": "rad-155-167",
    "name": "Exemplar of Demacia",
    "fullName": "Exemplar of Demacia",
    "setCode": "rad",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Jarvan IV"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a gear with Deploy, you may exhaust me and pay 1 Power to move a friendly unit to that battlefield.",
    "effectId": "rad-155-167"
  },
  "rad-156-167": {
    "id": "rad-156-167",
    "name": "Demacian Standard",
    "fullName": "Demacian Standard",
    "setCode": "rad",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isDeploy": true,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Device",
      "Jarvan IV"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Deploy"
    ],
    "rulesText": "Deploy • When one or more friendly units attack here, give one of them +2 Might this turn. • When you hold here, you may return this to its owner's hand.",
    "effectId": "rad-156-167"
  },
  "rad-157-167": {
    "id": "rad-157-167",
    "name": "Bandle Scouts' Academy",
    "fullName": "Bandle Scouts' Academy",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hide a card here, play a Gold gear token exhausted.",
    "effectId": "rad-157-167"
  },
  "rad-159-167": {
    "id": "rad-159-167",
    "name": "Black Rose Sanctum",
    "fullName": "Black Rose Sanctum",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "For each player, the first time each turn a non-token unit they control dies here, they play a 1 Might Recruit unit token to their base.",
    "effectId": "rad-159-167"
  },
  "rad-161-167": {
    "id": "rad-161-167",
    "name": "Durand Memorial",
    "fullName": "Durand Memorial",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you defend here, choose a unit you control here. Give it Tank this combat.",
    "effectId": "rad-161-167"
  },
  "rad-162-167": {
    "id": "rad-162-167",
    "name": "Firelights' Hideout",
    "fullName": "Firelights' Hideout",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "When you conquer here, the next unit you play this turn has Accelerate.",
    "effectId": "rad-162-167"
  },
  "rad-163-167": {
    "id": "rad-163-167",
    "name": "Hunters' Circle",
    "fullName": "Hunters' Circle",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "For each player, the first unit or gear they play here on their turn costs 1 Energy less.",
    "effectId": "rad-163-167"
  },
  "rad-164-167": {
    "id": "rad-164-167",
    "name": "Packed Amphitheater",
    "fullName": "Packed Amphitheater",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Champion units here have +1 Might.",
    "effectId": "rad-164-167"
  },
  "rad-165-167": {
    "id": "rad-165-167",
    "name": "Rakelstake",
    "fullName": "Rakelstake",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Predict"
    ],
    "rulesText": "For each player, the first time they play a unit or gear here each turn, they Predict.",
    "effectId": "rad-165-167"
  },
  "rad-166-167": {
    "id": "rad-166-167",
    "name": "Ruined Monastery",
    "fullName": "Ruined Monastery",
    "setCode": "rad",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, you may discard 1 and channel 1 rune exhausted.",
    "effectId": "rad-166-167"
  },
  "rad-sp3-005": {
    "id": "rad-sp3-005",
    "name": "Evelynn",
    "subtitle": "In Control",
    "fullName": "Evelynn, In Control",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "disarmValue": 1,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Evelynn"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Disarm"
    ],
    "rulesText": "Disarm • When I hold, if you control a facedown card here, score 1 point.",
    "effectId": "rad-sp3-005"
  },
  "rad-sp5-005": {
    "id": "rad-sp5-005",
    "name": "Seraphine",
    "subtitle": "Not Alone",
    "fullName": "Seraphine, Not Alone",
    "setCode": "rad",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Piltover",
      "Seraphine"
    ],
    "energy": 5,
    "power": 1,
    "might": 1,
    "keywords": [],
    "rulesText": "When you play me or when I become exhausted, play a 1 Might Recruit unit token to your base. • I have +1 Might for each other exhausted unit you control.",
    "effectId": "rad-sp5-005"
  },
  "sfd-003-221": {
    "id": "sfd-003-221",
    "name": "Blood Rush",
    "fullName": "Blood Rush",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "repeatCostEnergy": 1,
    "repeatCostPower": 0,
    "domains": [
      "Fury"
    ],
    "tags": [],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action",
      "Repeat"
    ],
    "rulesText": "Action • Repeat 1 Energy • Give a unit Assault 2 this turn.",
    "effectId": "sfd-003-221"
  },
  "sfd-007-221": {
    "id": "sfd-007-221",
    "name": "Gem Jammer",
    "fullName": "Gem Jammer",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Mech",
      "Bandle City"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When you play me, give a unit Ganking this turn.",
    "effectId": "sfd-007-221"
  },
  "sfd-008-221": {
    "id": "sfd-008-221",
    "name": "Sentinel Adept",
    "fullName": "Sentinel Adept",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Shadow Isles",
      "Sentinel"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Weaponmaster"
    ],
    "rulesText": "Weaponmaster",
    "effectId": "sfd-008-221"
  },
  "sfd-020-221": {
    "id": "sfd-020-221",
    "name": "Draven",
    "subtitle": "Vanquisher",
    "fullName": "Draven, Vanquisher",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Draven",
      "Noxus"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "When I win a combat, play a Gold gear token exhausted. • When I attack or defend, you may pay 1 Domain Power to give me +2 Might this turn.",
    "effectId": "sfd-020-221"
  },
  "sfd-021-221": {
    "id": "sfd-021-221",
    "name": "Ferrous Forerunner",
    "fullName": "Ferrous Forerunner",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Mech",
      "Yordle",
      "Bandle City"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Play two 3 Might Mech unit tokens to your base.",
    "effectId": "sfd-021-221"
  },
  "sfd-022-221": {
    "id": "sfd-022-221",
    "name": "Long Sword",
    "fullName": "Long Sword",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 2,
    "power": 1,
    "might": 2,
    "keywords": [
      "Equip",
      "Quick-Draw"
    ],
    "rulesText": "Quick-Draw • Equip 1 Domain Power",
    "effectId": "sfd-022-221"
  },
  "sfd-026-221": {
    "id": "sfd-026-221",
    "name": "Rumble",
    "subtitle": "Hotheaded",
    "fullName": "Rumble, Hotheaded",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Mech",
      "Yordle",
      "Rumble",
      "Bandle City"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "Your Mechs each have Assault. • When I conquer, you may recycle another friendly unit to play a Mech from your trash. Reduce its Energy cost by the Might of the unit you recycled.",
    "effectId": "sfd-026-221"
  },
  "sfd-028-221": {
    "id": "sfd-028-221",
    "name": "Lucian",
    "subtitle": "Gunslinger",
    "fullName": "Lucian, Gunslinger",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Lucian",
      "Demacia",
      "Sentinel"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "Assault • When I attack, deal damage equal to my Assault to an enemy unit here.",
    "effectId": "sfd-028-221"
  },
  "sfd-029-221": {
    "id": "sfd-029-221",
    "name": "Rek'Sai",
    "subtitle": "Breacher",
    "fullName": "Rek'Sai, Breacher",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Rek'Sai",
      "The Void"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Accelerate",
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "Accelerate • Assault • Friendly units played from anywhere other than a player's hand have Accelerate.",
    "effectId": "sfd-029-221"
  },
  "sfd-031-221": {
    "id": "sfd-031-221",
    "name": "Desert's Call",
    "fullName": "Desert's Call",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "repeatCostEnergy": 2,
    "repeatCostPower": 0,
    "domains": [
      "Calm"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Repeat"
    ],
    "rulesText": "Repeat 2 Energy • Play a 2 Might Sand Soldier unit token.",
    "effectId": "sfd-031-221"
  },
  "sfd-033-221": {
    "id": "sfd-033-221",
    "name": "Doran's Shield",
    "fullName": "Doran's Shield",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 1,
    "power": 0,
    "might": 1,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-033-221"
  },
  "sfd-050-221": {
    "id": "sfd-050-221",
    "name": "Azir",
    "subtitle": "Ascendant",
    "fullName": "Azir, Ascendant",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Bird",
      "Azir",
      "Shurima"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "1 Domain Power : Action — Choose a unit you control. Move me to its location and it to my original location. If it's equipped, you may attach one of its Equipment to me. Use only once per turn.",
    "effectId": "sfd-050-221",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "sfd-054-221": {
    "id": "sfd-054-221",
    "name": "Jax",
    "subtitle": "Unmatched",
    "fullName": "Jax, Unmatched",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Jax",
      "Icathia"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • Your Equipment everywhere have Quick-Draw.",
    "effectId": "sfd-054-221"
  },
  "sfd-056-221": {
    "id": "sfd-056-221",
    "name": "Sterak's Gage",
    "fullName": "Sterak's Gage",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 3,
    "power": 2,
    "might": 3,
    "keywords": [
      "Equip",
      "Quick-Draw"
    ],
    "rulesText": "Quick-Draw • Equip 1 Domain Power",
    "effectId": "sfd-056-221"
  },
  "sfd-057-221": {
    "id": "sfd-057-221",
    "name": "Irelia",
    "subtitle": "Fervent",
    "fullName": "Irelia, Fervent",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Irelia",
      "Ionia"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • When you choose or ready me, give me +1 Might this turn.",
    "effectId": "sfd-057-221"
  },
  "sfd-058-221": {
    "id": "sfd-058-221",
    "name": "Ornn",
    "subtitle": "Blacksmith",
    "fullName": "Ornn, Blacksmith",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ornn",
      "Freljord"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When you play me or when I hold, look at the top 4 cards of your Main Deck. You may reveal a gear from among them and draw it. Then recycle the rest.",
    "effectId": "sfd-058-221"
  },
  "sfd-062-221": {
    "id": "sfd-062-221",
    "name": "Bubble Bot",
    "fullName": "Bubble Bot",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Mech",
      "Yordle",
      "Bandle City"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, ready another friendly Mech.",
    "effectId": "sfd-062-221"
  },
  "sfd-065-221": {
    "id": "sfd-065-221",
    "name": "Forecaster",
    "fullName": "Forecaster",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Mech",
      "Yordle",
      "Bandle City"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "Your Mechs have Vision.",
    "effectId": "sfd-065-221"
  },
  "sfd-069-221": {
    "id": "sfd-069-221",
    "name": "Plundering Poro",
    "fullName": "Plundering Poro",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Poro",
      "Pirate",
      "Bilgewater"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [],
    "rulesText": "When I conquer, play a Gold gear token exhausted.",
    "effectId": "sfd-069-221"
  },
  "sfd-073-221": {
    "id": "sfd-073-221",
    "name": "Experimental Hexplate",
    "fullName": "Experimental Hexplate",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 1,
    "power": 0,
    "might": 1,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-073-221"
  },
  "sfd-082-221": {
    "id": "sfd-082-221",
    "name": "Ezreal",
    "subtitle": "Dashing",
    "fullName": "Ezreal, Dashing",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ezreal",
      "Piltover"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When I attack or defend, deal damage equal to my Might to an enemy unit here. • I don't deal combat damage. • 1 Domain Power : Action — Move me to your base.",
    "effectId": "sfd-082-221",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "sfd-085-221": {
    "id": "sfd-085-221",
    "name": "Ornn",
    "subtitle": "Forge God",
    "fullName": "Ornn, Forge God",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Ornn",
      "Freljord"
    ],
    "energy": 6,
    "power": 0,
    "might": 4,
    "keywords": [
      "Weaponmaster",
      "Deflect"
    ],
    "deflectValue": 2,
    "rulesText": "Deflect 2 • Weaponmaster • I have +1 Might for each friendly gear.",
    "effectId": "sfd-085-221"
  },
  "sfd-086-221": {
    "id": "sfd-086-221",
    "name": "World Atlas",
    "fullName": "World Atlas",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-086-221"
  },
  "sfd-088-221": {
    "id": "sfd-088-221",
    "name": "Renata Glasc",
    "subtitle": "Mastermind",
    "fullName": "Renata Glasc, Mastermind",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Renata Glasc",
      "Zaun"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "1 Energy, 1 Domain Power : Draw 1. • 4 Energy, 1 Domain Power 1 Domain Power 1 Domain Power 1 Domain Power , Exhaust: Score 1 point. • Use my abilities only while I'm at a battlefield.",
    "effectId": "sfd-088-221",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "sfd-089-221": {
    "id": "sfd-089-221",
    "name": "Rumble",
    "subtitle": "Scrapper",
    "fullName": "Rumble, Scrapper",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Mech",
      "Yordle",
      "Rumble",
      "Bandle City"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "Your Mechs have +1 Might. • When I hold, play a 3 Might Mech unit token to your base.",
    "effectId": "sfd-089-221"
  },
  "sfd-095-221": {
    "id": "sfd-095-221",
    "name": "Doran's Blade",
    "fullName": "Doran's Blade",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Body"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-095-221"
  },
  "sfd-097-221": {
    "id": "sfd-097-221",
    "name": "Punch First",
    "fullName": "Punch First",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 1,
    "power": 2,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Give a unit +5 Might this turn.",
    "effectId": "sfd-097-221"
  },
  "sfd-099-221": {
    "id": "sfd-099-221",
    "name": "Veteran Poro",
    "fullName": "Veteran Poro",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Poro",
      "Freljord"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Weaponmaster"
    ],
    "rulesText": "Weaponmaster",
    "effectId": "sfd-099-221"
  },
  "sfd-106-221": {
    "id": "sfd-106-221",
    "name": "Show of Strength",
    "fullName": "Show of Strength",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Draw 1 for each of your Mighty units.",
    "effectId": "sfd-106-221"
  },
  "sfd-108-221": {
    "id": "sfd-108-221",
    "name": "Warmog's Armor",
    "fullName": "Warmog's Armor",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Body"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 1,
    "power": 0,
    "might": 1,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-108-221"
  },
  "sfd-110-221": {
    "id": "sfd-110-221",
    "name": "Fiora",
    "subtitle": "Peerless",
    "fullName": "Fiora, Peerless",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Fiora",
      "Demacia"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When I attack or defend one on one, double my Might this combat.",
    "effectId": "sfd-110-221"
  },
  "sfd-113-221": {
    "id": "sfd-113-221",
    "name": "Lucian",
    "subtitle": "Merciless",
    "fullName": "Lucian, Merciless",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Lucian",
      "Demacia",
      "Sentinel"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Weaponmaster"
    ],
    "rulesText": "Weaponmaster • The first time I conquer each turn, ready me.",
    "effectId": "sfd-113-221"
  },
  "sfd-115-221": {
    "id": "sfd-115-221",
    "name": "Trinity Force",
    "fullName": "Trinity Force",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Body"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 4,
    "power": 0,
    "might": 2,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-115-221"
  },
  "sfd-119-221": {
    "id": "sfd-119-221",
    "name": "Jax",
    "subtitle": "Unrelenting",
    "fullName": "Jax, Unrelenting",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Jax",
      "Icathia"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [
      "Weaponmaster"
    ],
    "rulesText": "Weaponmaster • When you attach an Equipment to me, you may pay 1 Energy to draw 1.",
    "effectId": "sfd-119-221"
  },
  "sfd-120-221": {
    "id": "sfd-120-221",
    "name": "Sivir",
    "subtitle": "Ambitious",
    "fullName": "Sivir, Ambitious",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Sivir",
      "Shurima"
    ],
    "energy": 6,
    "power": 3,
    "might": 7,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 2,
    "rulesText": "Deflect 2 • When I conquer after an attack, if you assigned 5 or more excess damage to enemy units, you may deal that much to an enemy unit.",
    "effectId": "sfd-120-221"
  },
  "sfd-124-221": {
    "id": "sfd-124-221",
    "name": "Doran's Ring",
    "fullName": "Doran's Ring",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 1,
    "power": 0,
    "might": 1,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-124-221"
  },
  "sfd-130-221": {
    "id": "sfd-130-221",
    "name": "Treasure Hunter",
    "fullName": "Treasure Hunter",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Shurima"
    ],
    "energy": 2,
    "power": 0,
    "might": 1,
    "keywords": [],
    "rulesText": "When I move, play a Gold gear token exhausted.",
    "effectId": "sfd-130-221"
  },
  "sfd-133-221": {
    "id": "sfd-133-221",
    "name": "Boots of Swiftness",
    "fullName": "Boots of Swiftness",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": false,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Equipment"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 1 Domain Power",
    "effectId": "sfd-133-221"
  },
  "sfd-141-221": {
    "id": "sfd-141-221",
    "name": "Irelia",
    "subtitle": "Graceful",
    "fullName": "Irelia, Graceful",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Irelia",
      "Ionia"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "Your spells that choose me cost 1 Energy or 1 Power less.",
    "effectId": "sfd-141-221"
  },
  "sfd-143-221": {
    "id": "sfd-143-221",
    "name": "Sivir",
    "subtitle": "Mercenary",
    "fullName": "Sivir, Mercenary",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Sivir",
      "Shurima"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • If you've spent at least 1 Power 1 Power this turn, I have +2 Might and Ganking.",
    "effectId": "sfd-143-221"
  },
  "sfd-148-221": {
    "id": "sfd-148-221",
    "name": "Draven",
    "subtitle": "Audacious",
    "fullName": "Draven, Audacious",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Draven",
      "Noxus"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • The first time I win a combat each turn, you score 1 point. • When I die in combat, choose an opponent. They score 1 point.",
    "effectId": "sfd-148-221"
  },
  "sfd-149-221": {
    "id": "sfd-149-221",
    "name": "Ezreal",
    "subtitle": "Prodigy",
    "fullName": "Ezreal, Prodigy",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Ezreal",
      "Piltover"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, discard 1, then draw 2. • Optional additional costs you pay cost 1 Energy or 1 Power less.",
    "effectId": "sfd-149-221"
  },
  "sfd-155-221": {
    "id": "sfd-155-221",
    "name": "Honest Broker",
    "fullName": "Honest Broker",
    "setCode": "sfd",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Ionia"
    ],
    "energy": 2,
    "power": 0,
    "might": 2,
    "keywords": [
      "Deathknell"
    ],
    "rulesText": "Deathknell — Play a Gold gear token exhausted.",
    "effectId": "sfd-155-221"
  },
  "sfd-162-221": {
    "id": "sfd-162-221",
    "name": "Blood Money",
    "fullName": "Blood Money",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [],
    "energy": 2,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Kill a unit at a battlefield with 2 Might or less. If it was an enemy unit, play a Gold gear token exhausted. If it was a friendly unit, play two Gold gear tokens exhausted.",
    "effectId": "sfd-162-221"
  },
  "sfd-170-221": {
    "id": "sfd-170-221",
    "name": "Rek'Sai",
    "subtitle": "Swarm Queen",
    "fullName": "Rek'Sai, Swarm Queen",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Rek'Sai",
      "The Void"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When I attack, you may reveal the top 2 cards of your Main Deck. You may banish one, then play it. If it is a unit, you may play it here. Recycle the rest.",
    "effectId": "sfd-170-221"
  },
  "sfd-171-221": {
    "id": "sfd-171-221",
    "name": "Renata Glasc",
    "subtitle": "Industrialist",
    "fullName": "Renata Glasc, Industrialist",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Renata Glasc",
      "Zaun"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "Your tokens enter ready.",
    "effectId": "sfd-171-221"
  },
  "sfd-177-221": {
    "id": "sfd-177-221",
    "name": "Azir",
    "subtitle": "Sovereign",
    "fullName": "Azir, Sovereign",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Bird",
      "Azir",
      "Shurima"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • When I attack, you may move any number of your token units to this battlefield.",
    "effectId": "sfd-177-221"
  },
  "sfd-180-221": {
    "id": "sfd-180-221",
    "name": "Fiora",
    "subtitle": "Worthy",
    "fullName": "Fiora, Worthy",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Fiora",
      "Demacia"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When a unit you control becomes Mighty, you may pay 1 Domain Power to ready it.",
    "effectId": "sfd-180-221"
  },
  "sfd-181-221": {
    "id": "sfd-181-221",
    "name": "Mechanized Menace",
    "fullName": "Mechanized Menace",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Rumble"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Your Mechs have Shield.",
    "effectId": "sfd-181-221"
  },
  "sfd-182-221": {
    "id": "sfd-182-221",
    "name": "Danger Zone",
    "fullName": "Danger Zone",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "repeatCostEnergy": 1,
    "repeatCostPower": 1,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Rumble"
    ],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction",
      "Repeat"
    ],
    "rulesText": "Reaction • Repeat 1 Energy, 1 Domain Power • Give your Mechs +1 Might this turn.",
    "effectId": "sfd-182-221"
  },
  "sfd-183-221": {
    "id": "sfd-183-221",
    "name": "Purifier",
    "fullName": "Purifier",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Lucian"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Your Equipment each give Assault.",
    "effectId": "sfd-183-221"
  },
  "sfd-184-221": {
    "id": "sfd-184-221",
    "name": "Relentless Pursuit",
    "fullName": "Relentless Pursuit",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Lucian"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Move a friendly unit. You may attach up to one Equipment with the same controller to it. This turn, that unit has \"When I conquer, you may move me to my base.\"",
    "effectId": "sfd-184-221"
  },
  "sfd-185-221": {
    "id": "sfd-185-221",
    "name": "Glorious Executioner",
    "fullName": "Glorious Executioner",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Draven"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you win a combat, draw 1.",
    "effectId": "sfd-185-221"
  },
  "sfd-186-221": {
    "id": "sfd-186-221",
    "name": "Spinning Axe",
    "fullName": "Spinning Axe",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Draven",
      "Equipment"
    ],
    "energy": 2,
    "power": 1,
    "might": 3,
    "keywords": [
      "Temporary",
      "Equip",
      "Quick-Draw"
    ],
    "rulesText": "Quick-Draw • Equip 1 Domain Power • Temporary",
    "effectId": "sfd-186-221"
  },
  "sfd-187-221": {
    "id": "sfd-187-221",
    "name": "Void Burrower",
    "fullName": "Void Burrower",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Rek'Sai"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer, you may exhaust me to reveal the top 2 cards of your Main Deck. You may banish one, then play it. Recycle the rest.",
    "effectId": "sfd-187-221"
  },
  "sfd-188-221": {
    "id": "sfd-188-221",
    "name": "Void Rush",
    "fullName": "Void Rush",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Rek'Sai"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Reveal the top 2 cards of your Main Deck. You may banish one, then play it, reducing its cost by 2 Energy . Draw any you didn't banish.",
    "effectId": "sfd-188-221"
  },
  "sfd-189-221": {
    "id": "sfd-189-221",
    "name": "Fire Below the Mountain",
    "fullName": "Fire Below the Mountain",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ornn"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Add 1 Power . Use only to play gear or use gear abilities.",
    "effectId": "sfd-189-221",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "sfd-190-221": {
    "id": "sfd-190-221",
    "name": "Forgefire Cape",
    "fullName": "Forgefire Cape",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ornn",
      "Equipment"
    ],
    "energy": 4,
    "power": 2,
    "might": 3,
    "keywords": [
      "Equip",
      "Unique"
    ],
    "rulesText": "Unique • Equip 1 Domain Power",
    "effectId": "sfd-190-221"
  },
  "sfd-191-221": {
    "id": "sfd-191-221",
    "name": "Rabadon's Deathcrown",
    "fullName": "Rabadon's Deathcrown",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ornn",
      "Equipment"
    ],
    "energy": 4,
    "power": 2,
    "might": 3,
    "keywords": [
      "Equip",
      "Unique"
    ],
    "rulesText": "Unique • Equip 1 Domain Power",
    "effectId": "sfd-191-221"
  },
  "sfd-192-221": {
    "id": "sfd-192-221",
    "name": "Shurelya's Requiem",
    "fullName": "Shurelya's Requiem",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 0,
    "equipCostPower": 1,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Ornn",
      "Equipment"
    ],
    "energy": 4,
    "power": 2,
    "might": 2,
    "keywords": [
      "Equip",
      "Unique"
    ],
    "rulesText": "Unique • Equip 1 Domain Power • When you play this, ready your units.",
    "effectId": "sfd-192-221"
  },
  "sfd-193-221": {
    "id": "sfd-193-221",
    "name": "Grandmaster at Arms",
    "fullName": "Grandmaster at Arms",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Jax"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Attach a detached Equipment you control to a unit you control. • Exhaust: Attach an attached Equipment you control to a unit you control.",
    "effectId": "sfd-193-221",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "sfd-194-221": {
    "id": "sfd-194-221",
    "name": "Counter Strike",
    "fullName": "Counter Strike",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Jax"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Choose a unit. The next time that unit would be dealt damage this turn, prevent it. Draw 1.",
    "effectId": "sfd-194-221"
  },
  "sfd-195-221": {
    "id": "sfd-195-221",
    "name": "Blade Dancer",
    "fullName": "Blade Dancer",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Irelia"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you choose a friendly unit, you may exhaust me and pay 1 Power to ready it. • When you conquer, you may pay 1 Energy to ready me.",
    "effectId": "sfd-195-221"
  },
  "sfd-196-221": {
    "id": "sfd-196-221",
    "name": "Defiant Dance",
    "fullName": "Defiant Dance",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Irelia"
    ],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Give a unit +2 Might this turn and another unit -2 Might this turn.",
    "effectId": "sfd-196-221"
  },
  "sfd-197-221": {
    "id": "sfd-197-221",
    "name": "Emperor of the Sands",
    "fullName": "Emperor of the Sands",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Azir"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Your Sand Soldiers have Weaponmaster. • 1 Energy , Exhaust: Play a 2 Might Sand Soldier unit token to your base. Use only if you've played an Equipment this turn.",
    "effectId": "sfd-197-221",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "sfd-198-221": {
    "id": "sfd-198-221",
    "name": "Arise!",
    "fullName": "Arise!",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Azir"
    ],
    "energy": 6,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Play a 2 Might Sand Soldier unit token for each Equipment you control. Then do this: Ready up to two of them.",
    "effectId": "sfd-198-221"
  },
  "sfd-199-221": {
    "id": "sfd-199-221",
    "name": "Prodigal Explorer",
    "fullName": "Prodigal Explorer",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Ezreal"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Exhaust: Reaction — Draw 1. Use only if you've chosen enemy units and/or gear twice this turn with spells or unit abilities.",
    "effectId": "sfd-199-221",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "sfd-200-221": {
    "id": "sfd-200-221",
    "name": "Arcane Shift",
    "fullName": "Arcane Shift",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Ezreal"
    ],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Banish a friendly unit, then its owner plays it, ignoring its cost. Deal 3 to an enemy unit at a battlefield. Banish this.",
    "effectId": "sfd-200-221"
  },
  "sfd-201-221": {
    "id": "sfd-201-221",
    "name": "Chem-Baroness",
    "fullName": "Chem-Baroness",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Renata Glasc"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you or an ally hold, you may exhaust me to play a Gold gear token exhausted. • While your score is within 3 points of the Victory Score, your Gold Add an additional 1 Energy .",
    "effectId": "sfd-201-221"
  },
  "sfd-202-221": {
    "id": "sfd-202-221",
    "name": "Hostile Takeover",
    "fullName": "Hostile Takeover",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "Renata Glasc"
    ],
    "energy": 5,
    "power": 2,
    "might": 0,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • Take control of an enemy unit at a battlefield. Ready it. • Lose control of that unit and recall it at end of turn.",
    "effectId": "sfd-202-221"
  },
  "sfd-203-221": {
    "id": "sfd-203-221",
    "name": "Battle Mistress",
    "fullName": "Battle Mistress",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Sivir"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you recycle a rune, you may exhaust me to play a Gold gear token exhausted. • When one or more enemy units die, ready me.",
    "effectId": "sfd-203-221"
  },
  "sfd-204-221": {
    "id": "sfd-204-221",
    "name": "On the Hunt",
    "fullName": "On the Hunt",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Sivir"
    ],
    "energy": 1,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Ready your units.",
    "effectId": "sfd-204-221"
  },
  "sfd-205-221": {
    "id": "sfd-205-221",
    "name": "Grand Duelist",
    "fullName": "Grand Duelist",
    "setCode": "sfd",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Fiora"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When one of your units becomes Mighty, you may exhaust me to channel 1 rune exhausted.",
    "effectId": "sfd-205-221"
  },
  "sfd-206-221": {
    "id": "sfd-206-221",
    "name": "Riposte",
    "fullName": "Riposte",
    "setCode": "sfd",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Fiora"
    ],
    "energy": 2,
    "power": 2,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Choose a friendly unit and a spell. Counter that spell and give that unit +Might equal to that spell's Energy cost this turn.",
    "effectId": "sfd-206-221"
  },
  "sfd-208-221": {
    "id": "sfd-208-221",
    "name": "Forge of the Fluft",
    "fullName": "Forge of the Fluft",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "While you control this battlefield, friendly legends have \"Exhaust: Attach an Equipment you control to a unit you control.\"",
    "effectId": "sfd-208-221"
  },
  "sfd-210-221": {
    "id": "sfd-210-221",
    "name": "Hall of Legends",
    "fullName": "Hall of Legends",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, you may pay 1 Energy to ready your legend.",
    "effectId": "sfd-210-221"
  },
  "sfd-213-221": {
    "id": "sfd-213-221",
    "name": "Ornn's Forge",
    "fullName": "Ornn's Forge",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "While you control this battlefield, the first friendly non-token gear played each turn costs 1 Energy less.",
    "effectId": "sfd-213-221"
  },
  "sfd-215-221": {
    "id": "sfd-215-221",
    "name": "Ravenbloom Conservatory",
    "fullName": "Ravenbloom Conservatory",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you defend here, reveal the top card of your Main Deck. If it's a spell, put it in your hand. Otherwise, recycle it.",
    "effectId": "sfd-215-221"
  },
  "sfd-217-221": {
    "id": "sfd-217-221",
    "name": "Seat of Power",
    "fullName": "Seat of Power",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, draw 1 for each other battlefield you or allies control.",
    "effectId": "sfd-217-221"
  },
  "sfd-218-221": {
    "id": "sfd-218-221",
    "name": "Sunken Temple",
    "fullName": "Sunken Temple",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here with one or more Mighty units, you may pay 1 Energy to draw 1.",
    "effectId": "sfd-218-221"
  },
  "sfd-220-221": {
    "id": "sfd-220-221",
    "name": "Treasure Hoard",
    "fullName": "Treasure Hoard",
    "setCode": "sfd",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, you may pay 1 Energy to play a Gold gear token exhausted.",
    "effectId": "sfd-220-221"
  },
  "unl-022a-219": {
    "id": "unl-022a-219",
    "name": "Jhin",
    "subtitle": "Murderous Artist",
    "fullName": "Jhin, Murderous Artist",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Jhin",
      "Ionia"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Ganking",
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • Ganking • When I move, Add 1 Energy, 1 Power .",
    "effectId": "unl-022a-219"
  },
  "unl-024a-219": {
    "id": "unl-024a-219",
    "name": "Rengar",
    "subtitle": "Unseen",
    "fullName": "Rengar, Unseen",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Cat",
      "Rengar",
      "Ixtal"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Accelerate",
      "Ganking",
      "Assault",
      "Deflect"
    ],
    "assaultValue": 2,
    "deflectValue": 1,
    "rulesText": "Accelerate • Assault 2 • Deflect • Ganking",
    "effectId": "unl-024a-219"
  },
  "unl-028a-219": {
    "id": "unl-028a-219",
    "name": "Pyke",
    "subtitle": "Dockside Butcher",
    "fullName": "Pyke, Dockside Butcher",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Pyke",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Hidden",
      "Ganking"
    ],
    "rulesText": "Hidden • Ganking • You may pay 1 Domain Power as an additional cost to play me. • When you play me, if you paid the additional cost, ready me and give me +2 Might this turn.",
    "effectId": "unl-028a-219"
  },
  "unl-030-219": {
    "id": "unl-030-219",
    "name": "Vi",
    "subtitle": "Hotheaded",
    "fullName": "Vi, Hotheaded",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Vi",
      "Zaun"
    ],
    "energy": 4,
    "power": 0,
    "might": 3,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • 2 Energy, 1 Domain Power : Double my Might this turn.",
    "effectId": "unl-030-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 2,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "unl-033-219": {
    "id": "unl-033-219",
    "name": "Frisky Hunter",
    "fullName": "Frisky Hunter",
    "setCode": "unl",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Cat",
      "Zaun"
    ],
    "energy": 4,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "When you play me, play a 1 Might Bird unit token with Deflect here.",
    "effectId": "unl-033-219"
  },
  "unl-047-219": {
    "id": "unl-047-219",
    "name": "Mosstomper",
    "fullName": "Mosstomper",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "huntValue": 2,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Dog",
      "Ixtal"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Hunt"
    ],
    "rulesText": "Hunt 2 • Level 3— I have +1 Might and Deflect.",
    "effectId": "unl-047-219"
  },
  "unl-051a-219": {
    "id": "unl-051a-219",
    "name": "Ivern",
    "subtitle": "Nurturer",
    "fullName": "Ivern, Nurturer",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Ivern",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "When you play me or when I hold, look at the top 3 cards of your Main Deck. You may reveal a unit from among them and draw it. Recycle the rest. Then if you revealed a Bird, Cat, Dog, or Poro, do this: Buff a friendly unit.",
    "effectId": "unl-051a-219"
  },
  "unl-055a-219": {
    "id": "unl-055a-219",
    "name": "Vex",
    "subtitle": "Mocking",
    "fullName": "Vex, Mocking",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Yordle",
      "Vex",
      "Shadow Isles"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Tank",
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • Tank • When you Stun an enemy unit at a battlefield, you may move me to that battlefield.",
    "effectId": "unl-055a-219"
  },
  "unl-058a-219": {
    "id": "unl-058a-219",
    "name": "Lillia",
    "subtitle": "Protector of Dreams",
    "fullName": "Lillia, Protector of Dreams",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Fae",
      "Lillia",
      "Ionia"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "When you play a token unit, give me +1 Might this turn. • Your token units have Tank.",
    "effectId": "unl-058a-219"
  },
  "unl-059-219": {
    "id": "unl-059-219",
    "name": "Master Yi",
    "subtitle": "Unstoppable",
    "fullName": "Master Yi, Unstoppable",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Master Yi",
      "Ionia"
    ],
    "energy": 12,
    "power": 3,
    "might": 12,
    "keywords": [],
    "rulesText": "Level 3— I cost 2 Energy, 1 Domain Power less. • Level 6— I cost 4 Energy, 1 Domain Power 1 Domain Power less instead. • Level 11— I cost 6 Energy, 1 Domain Power 1 Domain Power 1 Domain Power less instead. • Level 16— I can't be chosen by enemy spells and abilities.",
    "effectId": "unl-059-219"
  },
  "unl-079-219": {
    "id": "unl-079-219",
    "name": "Diana",
    "subtitle": "Lunari",
    "fullName": "Diana, Lunari",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Diana",
      "Mount Targon"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Predict"
    ],
    "rulesText": "When a showdown begins here, you may pay 1 Energy to Predict, then reveal the top card of your Main Deck. If it's a spell, draw it.",
    "effectId": "unl-079-219"
  },
  "unl-082a-219": {
    "id": "unl-082a-219",
    "name": "Lillia",
    "subtitle": "Fae Fawn",
    "fullName": "Lillia, Fae Fawn",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Fae",
      "Lillia",
      "Ionia"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • When I move from a location, play a 3 Might Sprite unit token with Temporary there.",
    "effectId": "unl-082a-219"
  },
  "unl-089-219": {
    "id": "unl-089-219",
    "name": "Jhin",
    "subtitle": "Meticulous Killer",
    "fullName": "Jhin, Meticulous Killer",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Jhin",
      "Ionia"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Vision"
    ],
    "rulesText": "Vision • If you've spent 4 Energy or more to play a spell this turn, you may play me for 1 Domain Power .",
    "effectId": "unl-089-219"
  },
  "unl-090-219": {
    "id": "unl-090-219",
    "name": "LeBlanc",
    "subtitle": "Everywhere at Once",
    "fullName": "LeBlanc, Everywhere at Once",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Noxus",
      "LeBlanc"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Backline"
    ],
    "rulesText": "Backline • Your Temporary effects at my battlefield don't trigger.",
    "effectId": "unl-090-219"
  },
  "unl-113-219": {
    "id": "unl-113-219",
    "name": "Master Yi",
    "subtitle": "Tempered",
    "fullName": "Master Yi, Tempered",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "huntValue": 2,
    "domains": [
      "Body"
    ],
    "tags": [
      "Master Yi",
      "Ionia"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Hunt"
    ],
    "rulesText": "Hunt 2 • Level 6— I have Deflect and Ganking.",
    "effectId": "unl-113-219"
  },
  "unl-116-219": {
    "id": "unl-116-219",
    "name": "Poppy",
    "subtitle": "Paragon",
    "fullName": "Poppy, Paragon",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Yordle",
      "Demacia",
      "Poppy"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • When you play me, if an opponent's score is within 3 points of the Victory Score, ready me and gain 3 XP.",
    "effectId": "unl-116-219"
  },
  "unl-119-219": {
    "id": "unl-119-219",
    "name": "Kha'Zix",
    "subtitle": "Evolving Hunter",
    "fullName": "Kha'Zix, Evolving Hunter",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "huntValue": 1,
    "domains": [
      "Body"
    ],
    "tags": [
      "Kha'Zix",
      "The Void"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Hunt"
    ],
    "rulesText": "Hunt • When I attack, you may spend 3 XP to deal damage equal to my Might to an enemy unit here.",
    "effectId": "unl-119-219"
  },
  "unl-120a-219": {
    "id": "unl-120a-219",
    "name": "Rengar",
    "subtitle": "Trophy Hunter",
    "fullName": "Rengar, Trophy Hunter",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Cat",
      "Rengar",
      "Ixtal"
    ],
    "energy": 5,
    "power": 1,
    "might": 6,
    "keywords": [
      "Ambush"
    ],
    "rulesText": "Ambush • I can Ambush to a battlefield where there are enemy units, even if you don't have units there.",
    "effectId": "unl-120a-219"
  },
  "unl-143-219": {
    "id": "unl-143-219",
    "name": "Kha'Zix",
    "subtitle": "Mutating Horror",
    "fullName": "Kha'Zix, Mutating Horror",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Kha'Zix",
      "The Void"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Ambush"
    ],
    "rulesText": "Ambush • When I attack or defend, if an enemy unit is alone here, give me +2 Might this turn and gain 2 XP.",
    "effectId": "unl-143-219"
  },
  "unl-145-219": {
    "id": "unl-145-219",
    "name": "Pyke",
    "subtitle": "Returned",
    "fullName": "Pyke, Returned",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Pyke",
      "Bilgewater"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Hidden",
      "Backline"
    ],
    "rulesText": "Hidden • Backline • Once each turn, when an enemy unit dies while I'm at a battlefield, play a Gold gear token exhausted.",
    "effectId": "unl-145-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-149a-219": {
    "id": "unl-149a-219",
    "name": "Diana",
    "subtitle": "No Longer Human",
    "fullName": "Diana, No Longer Human",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Diana",
      "Mount Targon"
    ],
    "energy": 4,
    "power": 1,
    "might": 3,
    "keywords": [
      "Ambush"
    ],
    "rulesText": "Ambush • When you play a spell, give me +2 Might this turn.",
    "effectId": "unl-149a-219"
  },
  "unl-150a-219": {
    "id": "unl-150a-219",
    "name": "Vex",
    "subtitle": "Apathetic",
    "fullName": "Vex, Apathetic",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Yordle",
      "Vex",
      "Shadow Isles"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Deflect"
    ],
    "deflectValue": 1,
    "rulesText": "Deflect • When an opponent plays a unit while I'm at a battlefield, Stun it. They can't move it this turn.",
    "effectId": "unl-150a-219"
  },
  "unl-154-219": {
    "id": "unl-154-219",
    "name": "Crimson Pigeons",
    "fullName": "Crimson Pigeons",
    "setCode": "unl",
    "rarity": "Common",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Bird",
      "Noxus"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "I have +2 Might while I'm attacking with another unit.",
    "effectId": "unl-154-219"
  },
  "unl-167-219": {
    "id": "unl-167-219",
    "name": "Starhound",
    "fullName": "Starhound",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Dog",
      "Mount Targon"
    ],
    "energy": 5,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "When you play me, return a Bird, Cat, Dog, or Poro from your trash to your hand.",
    "effectId": "unl-167-219"
  },
  "unl-172a-219": {
    "id": "unl-172a-219",
    "name": "LeBlanc",
    "subtitle": "Fragmented",
    "fullName": "LeBlanc, Fragmented",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Noxus",
      "LeBlanc"
    ],
    "energy": 3,
    "power": 1,
    "might": 3,
    "keywords": [
      "Deathknell",
      "Assault"
    ],
    "assaultValue": 1,
    "rulesText": "Assault • Deathknell— Draw 1. If it's your Beginning Phase, draw 2 instead.",
    "effectId": "unl-172a-219"
  },
  "unl-176a-219": {
    "id": "unl-176a-219",
    "name": "Vi",
    "subtitle": "Peacekeeper",
    "fullName": "Vi, Peacekeeper",
    "setCode": "unl",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Vi",
      "Piltover"
    ],
    "energy": 5,
    "power": 1,
    "might": 5,
    "keywords": [
      "Ambush"
    ],
    "rulesText": "Ambush • When I attack, Stun an enemy unit here.",
    "effectId": "unl-176a-219"
  },
  "unl-177-219": {
    "id": "unl-177-219",
    "name": "Ivern",
    "subtitle": "Friend to All",
    "fullName": "Ivern, Friend to All",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Ivern",
      "Ionia"
    ],
    "energy": 6,
    "power": 0,
    "might": 6,
    "keywords": [],
    "rulesText": "As you play me, choose Bird, Cat, Dog, or Poro. I gain that tag. • When I conquer or hold, score 1 point if your units have all of the following tags among them — Bird, Cat, Dog, and Poro.",
    "effectId": "unl-177-219"
  },
  "unl-178-219": {
    "id": "unl-178-219",
    "name": "Poppy",
    "subtitle": "Defender of the Meek",
    "fullName": "Poppy, Defender of the Meek",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Yordle",
      "Demacia",
      "Poppy"
    ],
    "energy": 6,
    "power": 1,
    "might": 5,
    "keywords": [
      "Tank",
      "Ambush"
    ],
    "rulesText": "You may spend 3 XP as an additional cost to play me. If you do, I cost 3 Energy less. • Ambush • Tank",
    "effectId": "unl-178-219"
  },
  "unl-181-219": {
    "id": "unl-181-219",
    "name": "Virtuoso",
    "fullName": "Virtuoso",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Jhin"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a spell, if you spent 4 Energy or more, you may banish it. Then, if there are four spells banished with me, put each in its trash, channel 4 runes, and draw 1.",
    "effectId": "unl-181-219"
  },
  "unl-182-219": {
    "id": "unl-182-219",
    "name": "Curtain Call",
    "fullName": "Curtain Call",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "repeatCostEnergy": 2,
    "repeatCostPower": 2,
    "domains": [
      "Fury",
      "Mind"
    ],
    "tags": [
      "Jhin"
    ],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [
      "Repeat"
    ],
    "rulesText": "Repeat — 1 Energy / 1 Power / 1 Energy, 1 Power • Choose one you haven't already chosen — • - Draw 1. • - Deal 2 to a unit at a battlefield. • - Deal 3 to a unit at a base. • - Give a unit at a battlefield -4 Might this turn.",
    "effectId": "unl-182-219"
  },
  "unl-183-219": {
    "id": "unl-183-219",
    "name": "Pridestalker",
    "fullName": "Pridestalker",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Rengar"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a unit, give a unit +1 Might this turn.",
    "effectId": "unl-183-219"
  },
  "unl-184-219": {
    "id": "unl-184-219",
    "name": "Thrill of the Hunt",
    "fullName": "Thrill of the Hunt",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Rengar"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Banish a friendly unit, then its owner plays it to any battlefield, ignoring its cost.",
    "effectId": "unl-184-219"
  },
  "unl-185-219": {
    "id": "unl-185-219",
    "name": "Bloodharbor Ripper",
    "fullName": "Bloodharbor Ripper",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Pyke"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "1 Energy , Exhaust: Return a friendly unit at a battlefield to its owner's hand. Play a Gold gear token exhausted.",
    "effectId": "unl-185-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-186-219": {
    "id": "unl-186-219",
    "name": "Death from Below",
    "fullName": "Death from Below",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Pyke"
    ],
    "energy": 4,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Kill a unit at a battlefield. Then, if it had 3 Might or less, do this: You may play this from your trash for 1 Power .",
    "effectId": "unl-186-219"
  },
  "unl-187-219": {
    "id": "unl-187-219",
    "name": "Piltover Enforcer",
    "fullName": "Piltover Enforcer",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Vi"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer, if you assigned 3 or more excess damage, you may exhaust me to ready a unit.",
    "effectId": "unl-187-219"
  },
  "unl-188-219": {
    "id": "unl-188-219",
    "name": "Hextech Gauntlets",
    "fullName": "Hextech Gauntlets",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Gear",
    "isChampion": false,
    "isSignature": true,
    "isEquipment": true,
    "equipCostEnergy": 3,
    "equipCostPower": 1,
    "domains": [
      "Fury",
      "Order"
    ],
    "tags": [
      "Vi",
      "Equipment"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Equip"
    ],
    "rulesText": "Equip 3 Energy, 1 Power . This ability's Energy cost is reduced by the Might of the unit you choose.",
    "effectId": "unl-188-219"
  },
  "unl-189-219": {
    "id": "unl-189-219",
    "name": "Bashful Bloom",
    "fullName": "Bashful Bloom",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Lillia"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "4 Energy , Exhaust: Play a ready 3 Might Sprite unit token with Temporary. This ability costs 1 Energy less for each friendly unit with Temporary.",
    "effectId": "unl-189-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 4,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-190-219": {
    "id": "unl-190-219",
    "name": "Lilting Lullaby",
    "fullName": "Lilting Lullaby",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Lillia"
    ],
    "energy": 2,
    "power": 2,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Counter a spell. Its controller can't play spells this turn.",
    "effectId": "unl-190-219"
  },
  "unl-191-219": {
    "id": "unl-191-219",
    "name": "Wuju Master",
    "fullName": "Wuju Master",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Master Yi"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Level 6— Your units have +1 Might. • Level 11— Your units enter ready.",
    "effectId": "unl-191-219"
  },
  "unl-192-219": {
    "id": "unl-192-219",
    "name": "Alpha Strike",
    "fullName": "Alpha Strike",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Body"
    ],
    "tags": [
      "Master Yi"
    ],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Choose a friendly unit. It deals damage equal to its Might split among enemy units at battlefields. Then for each unit this kills, do this: Gain 1 XP.",
    "effectId": "unl-192-219"
  },
  "unl-193-219": {
    "id": "unl-193-219",
    "name": "Gloomist",
    "fullName": "Gloomist",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Vex"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you or an ally hold, you may exhaust me to draw 1.",
    "effectId": "unl-193-219"
  },
  "unl-194-219": {
    "id": "unl-194-219",
    "name": "Shadow",
    "fullName": "Shadow",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Chaos"
    ],
    "tags": [
      "Vex",
      "Shadow Isles"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [],
    "rulesText": "If you play me to a battlefield, I enter ready. • Action— 1 Energy, 1 Power , Exhaust: Stun an enemy unit attacking here.",
    "effectId": "unl-194-219",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 1,
    "activatedCostPower": 1,
    "activatedExhausts": true
  },
  "unl-195-219": {
    "id": "unl-195-219",
    "name": "Green Father",
    "fullName": "Green Father",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Ivern"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer or hold, you may exhaust me to replace that battlefield with a Brush battlefield token.",
    "effectId": "unl-195-219"
  },
  "unl-196-219": {
    "id": "unl-196-219",
    "name": "Daisy!",
    "fullName": "Daisy!",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Ivern",
      "Ionia"
    ],
    "energy": 9,
    "power": 2,
    "might": 8,
    "keywords": [],
    "rulesText": "I enter ready. • Reduce my cost by 1 Energy for each of the following tags among your units — Bird, Cat, Dog, and Poro. • When I attack while your units have all 4 tags, Stun an enemy unit here.",
    "effectId": "unl-196-219"
  },
  "unl-197-219": {
    "id": "unl-197-219",
    "name": "Scorn of the Moon",
    "fullName": "Scorn of the Moon",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Diana"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Reaction— Exhaust: Add 1 Energy . Spend this Energy only during showdowns.",
    "effectId": "unl-197-219",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-198-219": {
    "id": "unl-198-219",
    "name": "Moonfall",
    "fullName": "Moonfall",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Diana"
    ],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Choose a battlefield where you have units. You may move up to one enemy unit to that battlefield. Then give enemy units there -2 Might this turn.",
    "effectId": "unl-198-219"
  },
  "unl-199-219": {
    "id": "unl-199-219",
    "name": "Deceiver",
    "fullName": "Deceiver",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "LeBlanc"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer or hold, you may discard 1 and exhaust me to play a ready Reflection unit token there. It becomes a copy of another unit there. Give it Temporary.",
    "effectId": "unl-199-219"
  },
  "unl-200-219": {
    "id": "unl-200-219",
    "name": "Mirror Image",
    "fullName": "Mirror Image",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Order"
    ],
    "tags": [
      "LeBlanc"
    ],
    "energy": 3,
    "power": 2,
    "might": 0,
    "keywords": [],
    "rulesText": "Choose a unit. Play a ready Reflection unit token to your base. Then do this: It becomes a copy of that unit. Give it Temporary.",
    "effectId": "unl-200-219"
  },
  "unl-201-219": {
    "id": "unl-201-219",
    "name": "Voidreaver",
    "fullName": "Voidreaver",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Kha'Zix"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you win a combat, gain 1 XP. • Spend 1 XP, Exhaust: Buff a unit. • Spend 2 XP, Exhaust: Move an exhausted friendly unit from a battlefield to its base.",
    "effectId": "unl-201-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-202-219": {
    "id": "unl-202-219",
    "name": "Void Assault",
    "fullName": "Void Assault",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Chaos"
    ],
    "tags": [
      "Kha'Zix"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Move a friendly unit, then move an enemy unit.",
    "effectId": "unl-202-219"
  },
  "unl-203-219": {
    "id": "unl-203-219",
    "name": "Keeper of the Hammer",
    "fullName": "Keeper of the Hammer",
    "setCode": "unl",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Poppy"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold, gain 1 XP. • Spend 3 XP, Exhaust: Draw 1.",
    "effectId": "unl-203-219",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "unl-204-219": {
    "id": "unl-204-219",
    "name": "Keeper's Verdict",
    "fullName": "Keeper's Verdict",
    "setCode": "unl",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Poppy"
    ],
    "energy": 2,
    "power": 2,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • Choose an enemy unit at a battlefield. Its owner places it on the top or bottom of their Main Deck.",
    "effectId": "unl-204-219"
  },
  "unl-205-219": {
    "id": "unl-205-219",
    "name": "Abandoned Hall",
    "fullName": "Abandoned Hall",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When a player plays a spell, they may give a unit they control here +1 Might this turn.",
    "effectId": "unl-205-219"
  },
  "unl-208-219": {
    "id": "unl-208-219",
    "name": "Black Flame Altar",
    "fullName": "Black Flame Altar",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units here with Temporary have Shield.",
    "effectId": "unl-208-219"
  },
  "unl-210-219": {
    "id": "unl-210-219",
    "name": "Forbidding Waste",
    "fullName": "Forbidding Waste",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "While a unit here is defending alone, it has -2 Might.",
    "effectId": "unl-210-219"
  },
  "unl-211-219": {
    "id": "unl-211-219",
    "name": "Forgotten Library",
    "fullName": "Forgotten Library",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Predict"
    ],
    "rulesText": "While you control this battlefield, when you play a spell, if you spent 4 Energy or more, Predict.",
    "effectId": "unl-211-219"
  },
  "unl-213-219": {
    "id": "unl-213-219",
    "name": "Gardens of Becoming",
    "fullName": "Gardens of Becoming",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units here have \"Exhaust: Gain 1 XP.\"",
    "effectId": "unl-213-219"
  },
  "unl-214-219": {
    "id": "unl-214-219",
    "name": "Ripper's Bay",
    "fullName": "Ripper's Bay",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When a unit here is returned to a player's hand, that player may pay 1 Energy to channel 1 rune exhausted.",
    "effectId": "unl-214-219"
  },
  "unl-216-219": {
    "id": "unl-216-219",
    "name": "The Academy",
    "fullName": "The Academy",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you hold here, give your next spell this turn Repeat equal to its base cost.",
    "effectId": "unl-216-219"
  },
  "unl-217-219": {
    "id": "unl-217-219",
    "name": "Trapping Grounds",
    "fullName": "Trapping Grounds",
    "setCode": "unl",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, if you assigned 3 or more excess damage, play a 1 Might Bird unit token with Deflect.",
    "effectId": "unl-217-219"
  },
  "unl-t03": {
    "id": "unl-t03",
    "name": "Brush",
    "fullName": "Brush",
    "setCode": "unl",
    "rarity": "Common",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Bird, Cat, Dog, Poro, and Ivern units here have +1 Might. • When you score here, you may replace this with the battlefield it replaced.",
    "effectId": "unl-t03"
  },
  "ven-019-166": {
    "id": "ven-019-166",
    "name": "Renekton",
    "subtitle": "Rage Fueled",
    "fullName": "Renekton, Rage Fueled",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Shurima",
      "Renekton"
    ],
    "energy": 6,
    "power": 0,
    "might": 6,
    "keywords": [
      "Accelerate"
    ],
    "rulesText": "Accelerate • When I attack, if you control 4 or fewer runes, deal 2 to all enemy units here.",
    "effectId": "ven-019-166"
  },
  "ven-021-166": {
    "id": "ven-021-166",
    "name": "Akali",
    "subtitle": "Deadly Weapon",
    "fullName": "Akali, Deadly Weapon",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 2,
    "empowerCostPower": 1,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Ionia",
      "Akali"
    ],
    "energy": 3,
    "power": 0,
    "might": 3,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower 2 Energy, 1 Domain Power • When I move, you may deal 1 to a unit at a battlefield I moved to or from. If I'm Empowered, deal 2 instead. • Empowered— I have +1 Might.",
    "effectId": "ven-021-166"
  },
  "ven-023-166": {
    "id": "ven-023-166",
    "name": "Zed",
    "subtitle": "From the Shadows",
    "fullName": "Zed, From the Shadows",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Fury"
    ],
    "tags": [
      "Ionia",
      "Zed"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "You may discard 1 as an additional cost to play me. • When you play me, if you paid the additional cost, play a 0 Might Shadow Clone unit token.",
    "effectId": "ven-023-166"
  },
  "ven-038a-166": {
    "id": "ven-038a-166",
    "name": "Akali",
    "subtitle": "Silent",
    "fullName": "Akali, Silent",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Akali"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [],
    "rulesText": "I can't be chosen by enemy spells and abilities unless I'm in combat. • When I move to a battlefield, give me +2 Might this turn.",
    "effectId": "ven-038a-166"
  },
  "ven-042-166": {
    "id": "ven-042-166",
    "name": "Shen",
    "subtitle": "Scourge of Shadows",
    "fullName": "Shen, Scourge of Shadows",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Shen",
      "Ionia"
    ],
    "energy": 5,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "When I hold, if there is exactly one other unit you control here, draw 1.",
    "effectId": "ven-042-166"
  },
  "ven-046-166": {
    "id": "ven-046-166",
    "name": "Nasus",
    "subtitle": "Ascended",
    "fullName": "Nasus, Ascended",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 8,
    "empowerCostPower": 0,
    "domains": [
      "Calm"
    ],
    "tags": [
      "Dog",
      "Shurima",
      "Nasus"
    ],
    "energy": 8,
    "power": 1,
    "might": 8,
    "keywords": [
      "Empower",
      "Deflect"
    ],
    "deflectValue": 2,
    "rulesText": "Deflect 2 • Empower 8 Energy • Empowered— When I conquer, you score 1 point.",
    "effectId": "ven-046-166"
  },
  "ven-063-166": {
    "id": "ven-063-166",
    "name": "Nasus",
    "subtitle": "Guardian of Knowledge",
    "fullName": "Nasus, Guardian of Knowledge",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Dog",
      "Shurima",
      "Nasus"
    ],
    "energy": 5,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "Once each turn, when an enemy unit here dies, channel 1 rune exhausted.",
    "effectId": "ven-063-166"
  },
  "ven-068-166": {
    "id": "ven-068-166",
    "name": "Jayce",
    "subtitle": "Brilliant Inventor",
    "fullName": "Jayce, Brilliant Inventor",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Jayce",
      "Piltover"
    ],
    "energy": 6,
    "power": 1,
    "might": 6,
    "keywords": [],
    "rulesText": "When you play me or the first time you play a non-token gear each turn, you may ready something besides me that's exhausted.",
    "effectId": "ven-068-166"
  },
  "ven-069a-166": {
    "id": "ven-069a-166",
    "name": "Mel",
    "subtitle": "Newly Awakened",
    "fullName": "Mel, Newly Awakened",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 3,
    "empowerCostPower": 0,
    "domains": [
      "Mind"
    ],
    "tags": [
      "Mel"
    ],
    "energy": 4,
    "power": 1,
    "might": 4,
    "keywords": [
      "Empower"
    ],
    "rulesText": "When you play me, draw 1. • Empower 3 Energy • Empowered— Your spells and abilities can't be countered. If a spell or ability you control would give -Might to a unit it chooses, it gives an additional -1 Might.",
    "effectId": "ven-069a-166"
  },
  "ven-084a-166": {
    "id": "ven-084a-166",
    "name": "Ambessa",
    "subtitle": "The Wolf",
    "fullName": "Ambessa, The Wolf",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 3,
    "empowerCostPower": 1,
    "domains": [
      "Body"
    ],
    "tags": [
      "Ambessa"
    ],
    "energy": 4,
    "power": 0,
    "might": 4,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower 3 Energy, 1 Domain Power • Empowered— I have +3 Might and can't be dealt damage unless I'm in combat.",
    "effectId": "ven-084a-166"
  },
  "ven-088-166": {
    "id": "ven-088-166",
    "name": "Jayce",
    "subtitle": "Hammer in Hand",
    "fullName": "Jayce, Hammer in Hand",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Jayce",
      "Piltover"
    ],
    "energy": 4,
    "power": 1,
    "might": 5,
    "keywords": [],
    "rulesText": "When I become ready, choose one to give me this turn — • - Assault 2 • - Deflect 2 • - Ganking",
    "effectId": "ven-088-166"
  },
  "ven-092a-166": {
    "id": "ven-092a-166",
    "name": "Renekton",
    "subtitle": "Brute",
    "fullName": "Renekton, Brute",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Body"
    ],
    "tags": [
      "Renekton"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [],
    "rulesText": "1 Energy : Give me +1 Might this turn. • When my Might becomes 10 or more, empower me. • Empowered— I have Deflect and Ganking.",
    "effectId": "ven-092a-166",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": false
  },
  "ven-110a-166": {
    "id": "ven-110a-166",
    "name": "Mel",
    "subtitle": "Defiant Soul",
    "fullName": "Mel, Defiant Soul",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 0,
    "empowerCostPower": 0,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Mel"
    ],
    "energy": 5,
    "power": 0,
    "might": 4,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower — Discard a spell • When I become Empowered, banish an enemy unit at a battlefield with 3 Might or less.",
    "effectId": "ven-110a-166"
  },
  "ven-112-166": {
    "id": "ven-112-166",
    "name": "Zed",
    "subtitle": "Without a Sound",
    "fullName": "Zed, Without a Sound",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Ionia",
      "Zed"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [],
    "rulesText": "When I conquer, play a 0 Might Shadow Clone unit token to your base. • Action— 1 Energy, 1 Domain Power : Move me and a Shadow Clone you control to each other's locations.",
    "effectId": "ven-112-166",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 1,
    "activatedCostPower": 1,
    "activatedExhausts": false
  },
  "ven-113-166": {
    "id": "ven-113-166",
    "name": "Kennen",
    "subtitle": "Storm of Shuriken",
    "fullName": "Kennen, Storm of Shuriken",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Chaos"
    ],
    "tags": [
      "Yordle",
      "Kennen"
    ],
    "energy": 3,
    "power": 1,
    "might": 4,
    "keywords": [
      "Burn"
    ],
    "rulesText": "When you play me, Burn 2. • When I conquer, give a spell in your trash Flow equal to its cost this turn.",
    "effectId": "ven-113-166"
  },
  "ven-135a-166": {
    "id": "ven-135a-166",
    "name": "Kennen",
    "subtitle": "Keeper of Balance",
    "fullName": "Kennen, Keeper of Balance",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Yordle",
      "Kennen"
    ],
    "energy": 3,
    "power": 0,
    "might": 2,
    "keywords": [
      "Hidden"
    ],
    "rulesText": "Hidden • When you play me or I attack, you may pay 2 Energy to Stun a unit. • While there's a stunned enemy unit here, I have +2 Might.",
    "effectId": "ven-135a-166"
  },
  "ven-136-166": {
    "id": "ven-136-166",
    "name": "Ambessa",
    "subtitle": "Respected and Feared",
    "fullName": "Ambessa, Respected and Feared",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "empowerCostEnergy": 1,
    "empowerCostPower": 2,
    "domains": [
      "Order"
    ],
    "tags": [
      "Noxus",
      "Ambessa"
    ],
    "energy": 5,
    "power": 0,
    "might": 5,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower 1 Energy, 1 Domain Power 1 Domain Power • Empowered— I have Assault 2. • Empowered— When I attack, kill an enemy unit here with less Might than me.",
    "effectId": "ven-136-166"
  },
  "ven-138a-166": {
    "id": "ven-138a-166",
    "name": "Shen",
    "subtitle": "Leader of the Kinkou Order",
    "fullName": "Shen, Leader of the Kinkou Order",
    "setCode": "ven",
    "rarity": "Showcase",
    "cardType": "Unit",
    "isChampion": true,
    "isSignature": false,
    "domains": [
      "Order"
    ],
    "tags": [
      "Shen",
      "Ionia"
    ],
    "energy": 6,
    "power": 2,
    "might": 7,
    "keywords": [
      "Shield"
    ],
    "shieldValue": 1,
    "rulesText": "Shield • When I hold, if there is exactly one other unit you control here, you score 1 point.",
    "effectId": "ven-138a-166"
  },
  "ven-139-166": {
    "id": "ven-139-166",
    "name": "Rogue Assassin",
    "fullName": "Rogue Assassin",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "empowerCostEnergy": 3,
    "empowerCostPower": 1,
    "domains": [
      "Fury",
      "Calm"
    ],
    "tags": [
      "Akali"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower 3 Energy, 1 Power • Action— Exhaust: If it's your turn, move a friendly unit in a showdown to base and if I'm Empowered, ready it.",
    "effectId": "ven-139-166",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-140-166": {
    "id": "ven-140-166",
    "name": "Shuriken Flip",
    "fullName": "Shuriken Flip",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "flowCostEnergy": 3,
    "flowCostPower": 1,
    "domains": [
      "Fury",
      "Calm"
    ],
    "tags": [
      "Akali"
    ],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Flow"
    ],
    "rulesText": "Deal 2 to up to one enemy unit at a battlefield, then move a friendly unit. • Flow 3 Energy, 1 Power",
    "effectId": "ven-140-166"
  },
  "ven-141-166": {
    "id": "ven-141-166",
    "name": "Butcher of the Sands",
    "fullName": "Butcher of the Sands",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Renekton"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Reaction— 1 Power 1 Power , Exhaust: Add 2 Energy . Spend this Energy only to play units or activated abilities of units.",
    "effectId": "ven-141-166",
    "hasActivated": true,
    "activatedTiming": "reaction",
    "activatedCostEnergy": 0,
    "activatedCostPower": 2,
    "activatedExhausts": true
  },
  "ven-142-166": {
    "id": "ven-142-166",
    "name": "Dominus",
    "fullName": "Dominus",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Fury",
      "Body"
    ],
    "tags": [
      "Renekton"
    ],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [
      "Action"
    ],
    "rulesText": "Action • This turn, double a unit's Might and give it \" 1 Power 1 Power : Ready me.\"",
    "effectId": "ven-142-166"
  },
  "ven-143-166": {
    "id": "ven-143-166",
    "name": "Master of Shadows",
    "fullName": "Master of Shadows",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Zed"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you banish a card you own, empower me. • Action— Disempower me, Exhaust: Discard 1, then draw 1.",
    "effectId": "ven-143-166",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-144-166": {
    "id": "ven-144-166",
    "name": "Death Mark",
    "fullName": "Death Mark",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "flowCostEnergy": 1,
    "flowCostPower": 2,
    "domains": [
      "Fury",
      "Chaos"
    ],
    "tags": [
      "Zed"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Flow",
      "Burn"
    ],
    "rulesText": "Burn 3. • Play a 0 Might Shadow Clone unit token. • Flow 1 Energy, 1 Power 1 Power",
    "effectId": "ven-144-166"
  },
  "ven-145-166": {
    "id": "ven-145-166",
    "name": "Curator of the Sands",
    "fullName": "Curator of the Sands",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Nasus"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a unit, gear, or activated ability with Energy cost 7 Energy or more, you may exhaust me to ready up to 2 runes.",
    "effectId": "ven-145-166"
  },
  "ven-146-166": {
    "id": "ven-146-166",
    "name": "Siphoning Strike",
    "fullName": "Siphoning Strike",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Calm",
      "Mind"
    ],
    "tags": [
      "Nasus"
    ],
    "energy": 4,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Deal 4 to a unit at a battlefield. If you control 7 or more runes, deal 7 to it instead. When it dies this turn, channel 1 rune exhausted.",
    "effectId": "ven-146-166"
  },
  "ven-147-166": {
    "id": "ven-147-166",
    "name": "Eye of Twilight",
    "fullName": "Eye of Twilight",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Shen"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Action— Exhaust: Give a friendly unit Tank this turn.",
    "effectId": "ven-147-166",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-148-166": {
    "id": "ven-148-166",
    "name": "Shadow Dash",
    "fullName": "Shadow Dash",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "flowCostEnergy": 5,
    "flowCostPower": 2,
    "domains": [
      "Calm",
      "Order"
    ],
    "tags": [
      "Shen"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Flow"
    ],
    "rulesText": "Move an enemy unit to a battlefield where you have units. If you have exactly two units there, they each get +1 Might this turn. • Flow 5 Energy, 1 Power 1 Power",
    "effectId": "ven-148-166"
  },
  "ven-149-166": {
    "id": "ven-149-166",
    "name": "Defender of Tomorrow",
    "fullName": "Defender of Tomorrow",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "empowerCostEnergy": 2,
    "empowerCostPower": 2,
    "domains": [
      "Mind",
      "Body"
    ],
    "tags": [
      "Jayce"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower 2 Energy, 1 Power 1 Power • 1 Energy , Exhaust: Ready a gear. • Empowered— 1 Energy , Exhaust: Ready 2 gear.",
    "effectId": "ven-149-166",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 1,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-150-166": {
    "id": "ven-150-166",
    "name": "Acceleration Gate",
    "fullName": "Acceleration Gate",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Body"
    ],
    "tags": [
      "Jayce"
    ],
    "energy": 3,
    "power": 1,
    "might": 0,
    "keywords": [],
    "rulesText": "Ready up to 4 units, gear, and/or runes.",
    "effectId": "ven-150-166"
  },
  "ven-151-166": {
    "id": "ven-151-166",
    "name": "Soul's Reflection",
    "fullName": "Soul's Reflection",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Mel"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you empower something else, empower me. • Disempower me, Exhaust: Give a unit at a battlefield -2 Might this turn.",
    "effectId": "ven-151-166",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-152-166": {
    "id": "ven-152-166",
    "name": "Rebuttal",
    "fullName": "Rebuttal",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "domains": [
      "Mind",
      "Chaos"
    ],
    "tags": [
      "Mel"
    ],
    "energy": 1,
    "power": 1,
    "might": 0,
    "keywords": [
      "Reaction"
    ],
    "rulesText": "Reaction • Choose a spell with Energy cost no more than 4 Energy . You may pay 1 Power . If you do, gain control of it and you may make new choices for it. Otherwise, counter it.",
    "effectId": "ven-152-166"
  },
  "ven-153-166": {
    "id": "ven-153-166",
    "name": "Matriarch of War",
    "fullName": "Matriarch of War",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Ambessa"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you empower something else, empower me. • Disempower me, 1 Power , Exhaust: Ready a unit.",
    "effectId": "ven-153-166",
    "hasActivated": true,
    "activatedTiming": "main",
    "activatedCostEnergy": 0,
    "activatedCostPower": 1,
    "activatedExhausts": true
  },
  "ven-154-166": {
    "id": "ven-154-166",
    "name": "Public Execution",
    "fullName": "Public Execution",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "flowCostEnergy": 5,
    "flowCostPower": 2,
    "domains": [
      "Body",
      "Order"
    ],
    "tags": [
      "Ambessa"
    ],
    "energy": 2,
    "power": 1,
    "might": 0,
    "keywords": [
      "Flow"
    ],
    "rulesText": "Choose a friendly unit. Kill an enemy unit with less Might than it. • Flow 5 Energy, 1 Power 1 Power",
    "effectId": "ven-154-166"
  },
  "ven-155-166": {
    "id": "ven-155-166",
    "name": "Heart of the Tempest",
    "fullName": "Heart of the Tempest",
    "setCode": "ven",
    "rarity": "Rare",
    "cardType": "Legend",
    "isChampion": false,
    "isSignature": false,
    "domains": [
      "Order",
      "Chaos"
    ],
    "tags": [
      "Yordle",
      "Kennen"
    ],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you play a card from anywhere other than your hand, empower me. • Action— Disempower me, Exhaust: Give a unit Assault 2 this turn.",
    "effectId": "ven-155-166",
    "hasActivated": true,
    "activatedTiming": "action",
    "activatedCostEnergy": 0,
    "activatedCostPower": 0,
    "activatedExhausts": true
  },
  "ven-156-166": {
    "id": "ven-156-166",
    "name": "Lightning Rush",
    "fullName": "Lightning Rush",
    "setCode": "ven",
    "rarity": "Epic",
    "cardType": "Spell",
    "isChampion": false,
    "isSignature": true,
    "flowCostEnergy": 2,
    "flowCostPower": 1,
    "domains": [
      "Order",
      "Chaos"
    ],
    "tags": [
      "Kennen"
    ],
    "energy": 1,
    "power": 0,
    "might": 0,
    "keywords": [
      "Flow"
    ],
    "rulesText": "Look at the top 3 cards of your Main Deck. You may choose a card from among them and draw it. Put the rest into your trash. • Flow 2 Energy, 1 Power",
    "effectId": "ven-156-166"
  },
  "ven-158-166": {
    "id": "ven-158-166",
    "name": "Heisho",
    "subtitle": "Shell of the World",
    "fullName": "Heisho, Shell of the World",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Players ignore Deflect while paying for spells and abilities choosing something here.",
    "effectId": "ven-158-166"
  },
  "ven-159-166": {
    "id": "ven-159-166",
    "name": "Kinkou Temple",
    "fullName": "Kinkou Temple",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Units here with Tank have +1 Might.",
    "effectId": "ven-159-166"
  },
  "ven-161-166": {
    "id": "ven-161-166",
    "name": "Piltovan Forge",
    "fullName": "Piltovan Forge",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "While you control this battlefield, the first friendly gear activated ability played each turn costs 1 Energy less.",
    "effectId": "ven-161-166"
  },
  "ven-162-166": {
    "id": "ven-162-166",
    "name": "Protective Sands",
    "fullName": "Protective Sands",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When you conquer here, if you control 4 or fewer runes, you may pay 1 Energy to draw 1.",
    "effectId": "ven-162-166"
  },
  "ven-163-166": {
    "id": "ven-163-166",
    "name": "Risen Altar",
    "fullName": "Risen Altar",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "empowerCostEnergy": 1,
    "empowerCostPower": 1,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Empower"
    ],
    "rulesText": "Empower costs of your units here cost 1 Energy or 1 Power less.",
    "effectId": "ven-163-166"
  },
  "ven-164-166": {
    "id": "ven-164-166",
    "name": "Sandswept Tomb",
    "fullName": "Sandswept Tomb",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "Each spell that chooses one or more units here that are friendly to it costs 1 Power less.",
    "effectId": "ven-164-166"
  },
  "ven-165-166": {
    "id": "ven-165-166",
    "name": "Shadow Temple",
    "fullName": "Shadow Temple",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [
      "Burn"
    ],
    "rulesText": "When you hold here, Burn 3.",
    "effectId": "ven-165-166"
  },
  "ven-166-166": {
    "id": "ven-166-166",
    "name": "Threshold of the Gray",
    "fullName": "Threshold of the Gray",
    "setCode": "ven",
    "rarity": "Uncommon",
    "cardType": "Battlefield",
    "isChampion": false,
    "isSignature": false,
    "domains": [],
    "tags": [],
    "energy": 0,
    "power": 0,
    "might": 0,
    "keywords": [],
    "rulesText": "When combat starts here, the attacker and defender each Add 1 Energy .",
    "effectId": "ven-166-166"
  }
};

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
