// Farben und Eigenschaften je Material: [Farbe, Rauheit, Metall]. Bild und Lichtrechnung benutzen dieselben Farben.
export const STOFFE = {
  putz: [0xb09a78, 0.9, 0], stein: [0x9c9384, 0.9, 0], decke: [0xa8977a, 0.9, 0], pflaster: [0x8f8270, 0.85, 0], blech: [0x57503f, 0.8, 0.2],
  schotter: [0x786c5c, 1, 0], wagen: [0x2f4f38, 0.6, 0.1], wagendach: [0x8a8780, 0.6, 0.3],
  eisen: [0x3a3a36, 0.65, 0.35], schiene: [0x7a4a2e, 0.55, 0.5], schwelle: [0x4b4136, 0.9, 0], erde: [0x5c6038, 1, 0], holz: [0x7d5a38, 0.75, 0], leder: [0x7a4224, 0.6, 0],
  gummi: [0x141414, 0.8, 0], zifferblatt: [0xe9e2cc, 0.5, 0], laub: [0x6f8a35, 0.9, 0], stamm: [0x5a4a38, 0.9, 0], wasser: [0x1b1a14, 0.06, 0], glas: [0xcfd8cf, 0.12, 0],
  brocken: [0xa89878, 0.92, 0], ziegelstein: [0x7d4a37, 0.92, 0], altblech: [0x57503f, 0.8, 0.1], scherbe: [0x5f6f66, 0.08, 0], innen: [0x86704e, 0.6, 0], polster: [0x4c3328, 0.9, 0], birke: [0xc9c2b2, 0.8, 0],
  halm: [0x8a8450, 0.9, 0], lok: [0x4a3e32, 0.6, 0.2], lokrot: [0x6b3424, 0.65, 0.1], kohle: [0x17161a, 0.5, 0], messing: [0x9c7a3c, 0.4, 0.7], moebel: [0x5c3a22, 0.5, 0], wandbild: [0x8d8a6c, 0.9, 0], schirm: [0xa01f2c, 0.7, 0], kolben: [0x4a2c18, 0.95, 0], kerze: [0xd9cba6, 0.6, 0], heizung: [0x8c887a, 0.6, 0.1], moebelhell: [0x7a5436, 0.6, 0], altgold: [0x4a3828, 0.6, 0.4],
};
// Große Flächen bekommen eine eigene Lichtkarte, alles andere fragt das Lichtgitter im Raum ab.
export const LICHTKARTE = ['putz', 'stein', 'decke', 'pflaster', 'blech', 'schotter', 'wagen', 'wagendach'];
// Lichtgitter: an jedem Punkt Licht aus sechs Richtungen
export const GITTER = { von: [-11, -0.5, -64], bis: [18.8, 13.7, 19.2], zahl: [26, 13, 70] };
// Licht: Sonne in lux-artigen Einheiten (three.js = Blender), Himmel als Leuchtdichte
export const LICHT = { sonneFarbe: [1, 0.62, 0.30], sonne: 14, zenit: [0.42, 0.55, 0.72], horizont: [1.0, 0.80, 0.55], schein: [1.0, 0.62, 0.28], himmel: 1.5, scheinStaerke: 5 };
// Pflanzen und kleine Blätter kommen nicht in die Lichtrechnung; dort stehen die groben Kronen aus "laub" für die Bäume.
export const NUR_LICHT = ['laub'];
