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
  // Background talk, shown above people's heads while you play. Each group is one short exchange.
  banter: {
    deck: [
      [['twinA', 'Is the horizon supposed to tilt like that?'], ['twinB', 'Look at me, not at the horizon.']],
      [['twinB', 'I could steer this ship, you know.'], ['twinA', 'Please ask the captain first.']],
      [['twinB', 'Best honeymoon so far.'], ['twinA', 'It is our only honeymoon.']],
      [['cook', 'Who moved my big spoon?']],
      [['cook', 'Soup in an hour, if the sea behaves.'], ['twinA', 'Could mine be just bread?']],
      [['captain', 'Easy now, old girl. Easy.']],
      [['captain', 'Bea, is the stove off?'], ['cook', 'It is always off when you ask, Captain.']],
      [['him', 'I should have packed a warmer jacket.']],
      [['him', 'Look at that sunset. I ordered it specially.'], ['her', 'Sure you did.']]
    ],
    storm: [
      [['twinA', 'I take it back. I liked the gentle tilting.'], ['twinB', 'Hold my hand. Bend your knees.']],
      [['twinB', 'Did you see that lightning?'], ['twinA', 'My eyes are closed.']],
      [['cook', 'There go my good plates.']],
      [['cook', 'Captain! Is this normal?'], ['captain', 'Normal enough. Stay off the rails!']],
      [['captain', 'That wind has turned. I do not like it.']],
      [['him', 'Katja, watch out for those barrels!']],
      [['him', 'Okay, this part was not in the brochure.'], ['her', 'There was a brochure?']]
    ],
    island: [
      [['him', 'I think that tree is following us.'], ['her', 'You walked in a circle.']],
      [['him', 'What would you eat first, back home?'], ['her', 'Something hot. Anything hot.']],
      [['her', 'Can you still feel your toes?'], ['him', 'I can feel four. Good enough.']],
      [['him', 'It is pretty here, in a terrible way.']],
      [['her', 'Are you humming?'], ['him', 'It keeps the cold out. And the boars.']],
      [['him', 'Listen. No engines, no phones.'], ['her', 'No heating.']]
    ],
    raft: [
      [['him', 'Is the raft meant to creak like that?'], ['her', 'That is the sound of quality.']],
      [['him', 'I named her. The Marigold Two.'], ['her', 'Let us keep this one floating.']],
      [['captain', 'Mind the ice. The big part is under the water.']],
      [['captain', 'Good hands on that sail, sailor.'], ['her', 'I had to learn fast.']],
      [['cook', 'When we get home, I am making soup for everyone.'], ['captain', 'I will hold you to that, Bea.']],
      [['twinA', 'I am seasick again.'], ['twinB', 'Then we are nearly home.']],
      [['twinB', 'Can I steer for a bit?'], ['twinA', 'Please do not encourage her.']]
    ],
    beacon: [
      [['twinA', 'Do you think anyone is out there?'], ['twinB', 'Someone always is.']],
      [['cook', 'My feet are two blocks of ice.'], ['captain', 'Keep walking, Bea. It helps.']],
      [['captain', 'This beacon was old when I was young.']],
      [['twinB', 'We are telling everyone about this.'], ['twinA', 'Nobody will believe us.']],
      [['him', 'After you. You earned this one.']]
    ]
  },
  // Unhurried conversations on the cruise. Each person moves on to the next one when she comes back
  cruise: {
    him: [
      [['her', "You have been smiling at the sea for ten minutes."], ['him', "I'm not smiling at the sea. You keep walking in front of it."], ['her', "That was almost smooth."], ['him', "I practised it in the cabin."]],
      [['him', "What do you want to do tomorrow?"], ['her', "Nothing. I want to do nothing, very slowly, in the sun."], ['him', "I can help with that. I am extremely good at nothing."], ['her', "I know, Reni. I live with you."]],
      [['her', "Are you happy we came?"], ['him', "I was happy at the harbour, when you pretended the suitcase wasn't heavy."], ['her', "It wasn't heavy."], ['him', "You named it, Katja. You were swearing at it by name."]],
      [['him', "Listen. If I ever get lost, just follow the complaining."], ['her', "That is how I find you in the supermarket."]]
    ],
    captain: [
      [['Captain Ode', "Good evening! Enjoying the Marigold?"], ['her', "She's beautiful. Is she old?"], ['Captain Ode', "Thirty-one years, and never late. I can't say the same about myself."], ['her', "Is this your last trip?"], ['Captain Ode', "Second to last. That is what I tell my wife every time."]],
      [['her', "What is the strangest thing you have seen out here?"], ['Captain Ode', "A piano. Floating, upright, in the middle of nowhere."], ['her', "What did you do?"], ['Captain Ode', "We fished it out. You danced past it on your way here."]]
    ],
    cook: [
      [['Bea the cook', "You there, with the lovely hair. Taste this and be honest."], ['her', "It needs salt."], ['Bea the cook', "Finally! Eleven years I ask people, and everybody says it's wonderful."], ['her', "It is wonderful. It needs salt."]],
      [['her', "Do you ever get a day off?"], ['Bea the cook', "I had one in March. I spent it cooking."]]
    ],
    twins: [
      [['Ines', "We got married on Saturday! Do we look married?"], ['her', "You look very married."], ['Milo', "I look seasick."], ['Ines', "That's how you can tell."]],
      [['Milo', "How long have you two been together?"], ['her', "Long enough to know when he's lying about being hungry."], ['Ines', "Milo cried at the wedding."], ['Milo', "There was wind. It was a windy church."]]
    ]
  },
  // Longer talks with Reni on the island, when she walks up to him
  talks: [
    [['her', "What is the first thing you'll do when we get home?"], ['him', "Shower. Then sleep. Then shower again."], ['her', "I'm going to eat burek until I can't move."], ['him', "Can I come?"], ['her', "You can carry me home after."]],
    [['him', "Do you think anyone is looking for us?"], ['her', "Of course. My mother alone will have called three navies."], ['him', "Only three?"], ['her', "It's still early."]],
    [['her', "How do you stay so calm?"], ['him', "I'm not calm. I'm Latvian. It looks the same from outside."], ['her', "So inside you're screaming."], ['him', "Very quietly. In order not to bother anyone."]],
    [['him', "You were amazing back there, you know. On the ship."], ['her', "I was terrified."], ['him', "You can be both. You usually are."], ['her', "Was that a compliment?"], ['him', "I'm working on them."]],
    [['her', "Teach me something in Latvian."], ['him', "Say, es tevi mīlu."], ['her', "Es tevi mīlu. What did I just say?"], ['him', "You said, please give Reni the last berry."], ['her', "I know what it means, idiot. Volim te."]],
    [['him', "If we had to live here, what would you miss most?"], ['her', "Coffee. Real coffee. Then music. Then you, on the days you annoy me."], ['him', "I'd be right here."], ['her', "Exactly."]],
    [['her', "Is it always this cold where you come from?"], ['him', "No. Sometimes it's wet as well."], ['her', "You're really selling it."], ['him', "In June the sun barely sets. Everybody jumps over fires with flowers on their heads."], ['her', "And you say Serbians are loud."]],
    [['him', "I've been thinking. We should get a dog."], ['her', "We are lost on a frozen island."], ['him', "So it's not a no."], ['her', "It's a big dog. A warm one. I get to name it."]]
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
