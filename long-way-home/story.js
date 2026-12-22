// Everything personal lives here: names, looks, notes and the last message.
const STORY = {
  her: { name: 'Katja', look: { skin: '#f0c3a2', hair: '#2a1a17', style: 'long', eyes: '#3a2116', brow: '#2a1a17', lips: '#d9787a', top: '#fbf6ec', legs: '#5b86b5', shoes: '#f3efe8', belt: '#8a5a3a', gold: true, wide: true, femme: true, sandal: true, fabric: 'gauze', nose: .92, coat: '#e8705a' } },
  him: { name: 'Reni', look: { skin: '#efc0a0', hair: '#5a3c2b', style: 'swept', eyes: '#40566b', brow: '#4a3024', lips: '#cf8078', top: '#d8c7a6', legs: '#4a4f5a', shoes: '#efe9dd', collar: '#e9dcc0', stubble: true, tall: 1.07, fabric: 'waffle', nose: 1.12, coat: '#4a6b52' } },
  boat: 'Marigold',
  // Five messages in bottles, hidden through the game
  bottles: [
    "If you found this one, you're already doing better than me. I walked straight past it.",
    "Even in the worst moment, you're the person I'd want next to me.",
    "Things I'd take to an island:\n1. You.\n2. Snacks.\n3. The otter hat.",
    "I like who I am when I'm with you.",
    "Wherever we end up, I'm glad it's us."
  ],
  // Starting stats, 1 to 100. They grow slowly through use, and slower the higher they get.
  stats: {
    her:     { Speed: 60, Strength: 63, Swimming: 77, Cold: 34, Gathering: 46, Sailing: 21 },
    him:     { Speed: 52, Strength: 58, Swimming: 39, Cold: 81, Gathering: 76, Sailing: 43 },
    captain: { Speed: 24, Strength: 50, Swimming: 58, Cold: 77, Gathering: 38, Sailing: 93 },
    cook:    { Speed: 40, Strength: 63, Swimming: 31, Cold: 52, Gathering: 84, Sailing: 22 },
    twinA:   { Speed: 78, Strength: 46, Swimming: 19, Cold: 43, Gathering: 57, Sailing: 12 },
    twinB:   { Speed: 59, Strength: 35, Swimming: 74, Cold: 48, Gathering: 45, Sailing: 71 }
  },
  // Used only if he dies on the island and she finishes the story alone
  lostTitle: 'She made it home',
  lostMessage: "She lit the beacon for both of them.\nWherever she goes next, he's right there with her.",
  endTitle: 'We made it home',
  endMessage: "Storms, shipwrecks, islands that aren't on the map.\nI'd do all of it again, as long as it's with you."
};
