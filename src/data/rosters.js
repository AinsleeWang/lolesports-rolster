let n = 0;
const uid = (p) => p + (n++).toString(36);
const P = (name, pos, tier) => ({ id: uid("p"), name, pos, tier: tier || null });
const T = (name, players) => ({ id: uid("t"), name, logo: null, players: players || [] });

export const POSITIONS = [
  { id: "top", badge: "上", label: "上路" },
  { id: "jng", badge: "野", label: "打野" },
  { id: "mid", badge: "中", label: "中路" },
  { id: "bot", badge: "下", label: "下路" },
  { id: "sup", badge: "輔", label: "輔助" },
];

export function SEED() {
  n = 0;
  return [
    {
      id: "lck", tab: "LCK", name: "LCK",
      teams: [
        T("T1", [
          P("Doran", "top"),
          P("Oner", "jng", "like"),
          P("Faker", "mid", "fav"),
          P("Peyz", "bot"),
          P("Keria", "sup", "like"),
        ]),
        T("Hanwha Life", [
          P("Zeus", "top", "fav"),
          P("Kanavi", "jng", "fab"),
          P("Zeka", "mid", "fab"),
          P("Gumayusi", "bot", "like"),
          P("Delight", "sup"),
        ]),
        T("Gen.G", []),
        T("Dplus KIA", []),
      ],
    },
    { id: "lpl", tab: "LPL", name: "LPL", teams: [T("JDG", []), T("BLG", [])] },
    { id: "lcs", tab: "LCS", name: "LCS", teams: [T("Cloud9", []), T("FlyQuest", [])] },
    { id: "cblol", tab: "CBLOL", name: "CBLOL", teams: [T("LOUD", []), T("paiN", [])] },
  ];
}
