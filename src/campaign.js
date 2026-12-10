"use strict";
const FO = {};
FO.vent = { period: 4.5, warn: 2.85, open: 3.65, close: 3.9, halfWidth: 60, halfDepth: 35 };
FO.actions = ["repair", "dodge", "grab", "kick", "punch"];
FO.imagePath = (name) => "assets/" + name + ".webp";
FO.units = {
  rat: ["Racketeer", 45, 109, 8, 157],
  bulldog: ["Bulldog bruiser", 96, 61, 15, 212],
  monkey: ["Monkey thug", 49, 127, 7, 169],
  rabbit: ["Rabbit enforcer", 61, 116, 10, 193],
  clown: ["Clown doll", 68, 91, 9, 175],
  worker: ["Extraction crew", 76, 81, 12, 181],
  composite: ["Reconstruction", 116, 70, 15, 217],
  bunny: ["Bunny Knuckles", 325, 102, 17, 237],
  cotton: ["Mr. Cotton", 435, 84, 18, 221],
};
// Groups enter in order as Bear reaches their stretch of the belt.
FO.stages = [
  {
    title: "The Stuffed Rat",
    area: "Neon quarter",
    bg: "street",
    mission: "Break up the protection racket",
    groups: [
      ["rat", "rat"],
      ["monkey", "bulldog"],
      ["rabbit", "rat", "bulldog"],
    ],
    props: [
      ["chair", 500, 578],
      ["crate", 830, 550],
      ["window", 1400, 532],
      ["chair", 1850, 610],
    ],
  },
  {
    title: "The Nursery District",
    area: "Abandoned nursery",
    bg: "nursery",
    mission: "Get Patch out alive",
    groups: [
      ["clown", "rat"],
      ["monkey", "rabbit"],
      ["clown", "worker", "rabbit"],
    ],
    props: [
      ["crate", 510, 595],
      ["chair", 1100, 570],
      ["crate", 1690, 560],
    ],
  },
  {
    title: "Beyond the Railway",
    area: "Freight depot",
    bg: "railway",
    mission: "Survive the railway ambush",
    groups: [["rabbit", "monkey"], ["bulldog", "rat"], ["bunny"]],
    props: [
      ["crate", 540, 578],
      ["crate", 1230, 580],
      ["chair", 1760, 584],
    ],
  },
  {
    title: "Factory Seconds",
    area: "Extraction floor",
    bg: "plant",
    mission: "Break the locks · free the prisoners",
    groups: [
      ["worker", "worker"],
      ["composite", "clown"],
      ["worker", "composite"],
    ],
    props: [
      ["cage", 530, 574],
      ["crate", 785, 570],
      ["washer", 1080, 575],
      ["cage", 1320, 593],
      ["crate", 1780, 567],
    ],
  },
  {
    title: "No Original Parts",
    area: "Cotton & Co.",
    bg: "plant",
    mission: "Put Cotton out of business",
    groups: [["worker", "composite"], ["cotton"], ["worker", "rabbit"]],
    props: [
      ["crate", 500, 574],
      ["washer", 850, 565],
      ["crate", 1240, 594],
      ["crate", 1790, 594],
      ["press", 2010, 578],
    ],
  },
];
FO.intros = [
  [
    [
      "street",
      "The Stuffed Rat",
      "Velvet",
      "They came for the till, Bear. Then they asked what was inside the coat check girl.",
    ],
    [
      "street",
      "Protection money",
      "Bear",
      "Tell them the house has a new doorman.",
    ],
  ],
  [
    [
      "witness",
      "The Nursery District",
      "Bear",
      "Empty coats on every swing. No footprints leading away.",
    ],
    [
      "witness",
      "Under the rocking horse",
      "Patch",
      "I saw the trucks. Past the railway. Take me with you, mister.",
    ],
  ],
  [
    [
      "railway",
      "Beyond the Railway",
      "Bunny Knuckles",
      "The kid saw a truck. You saw the kid. That gives me two loose ends.",
    ],
  ],
  [
    [
      "plant",
      "Factory Seconds",
      "Patch",
      "Those pipes lead to the cages. I can open the doors if you break the locks.",
    ],
  ],
  [
    [
      "offer",
      "No Original Parts",
      "Mr. Cotton",
      "Which brother does he remember? I filled you with a dozen strangers, Bear. Even that memory could be secondhand.",
    ],
    [
      "offer",
      "The offer",
      "Mr. Cotton",
      "Work for me. Both of you will have fresh filling for the rest of your lives.",
    ],
    [
      "offer",
      "The answer",
      "Bear",
      "Then you already know whose fist this is.",
    ],
  ],
];
FO.outros = [
  [
    [
      "button",
      "The four-hole button",
      "Velvet",
      "They come back empty. This was caught in the lining of the last one.",
    ],
    [
      "button",
      "A familiar repair",
      "Bear",
      "Four holes. One chipped edge. I sewed that onto my brother myself.",
    ],
  ],
  [
    [
      "railway",
      "The last delivery",
      "Patch",
      "There. Cotton freight. They loaded the toys alive.",
    ],
  ],
  [
    [
      "tear",
      "Split seam",
      "Patch",
      "Hold still! I can get your stuffing back in.",
    ],
    ["tear", "Split seam", "Bear", "Don’t mix it with theirs, kid."],
  ],
  [
    [
      "clothesline",
      "The clothesline",
      "Brother",
      "I remember your voice. Were we small together?",
    ],
    [
      "clothesline",
      "The clothesline",
      "Bear",
      "Small enough. Put your arm around my neck.",
    ],
  ],
  [
    [
      "rescue",
      "Stuffing for the Damned",
      "Bear",
      "Keep your eyes on me. The roof can look after itself.",
    ],
    [
      "dawn",
      "An independent practice",
      "Stitches",
      "Bring him inside. Long job. He keeps every scrap he came in with.",
    ],
    [
      "street",
      "Neutral territory",
      "Velvet",
      "The Rat is open. Leave your colors at the door.",
    ],
    ["dawn", "Morning in Plushmore", "Patch", "I can carry the thread."],
    [
      "dawn",
      "Morning in Plushmore",
      "Bear",
      "Then keep up, kid. We’re walking.",
    ],
  ],
];
FO.keys = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyJ: "punch",
  KeyK: "kick",
  KeyL: "grab",
  Space: "dodge",
  KeyR: "repair",
};
FO.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
