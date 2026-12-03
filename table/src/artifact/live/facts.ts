// What the table knows: each topic (a video, or an idea for one) and its dated events.
// Sources: rail, videos/mrt-history/sources.md; airports, artifact/research-airports.md; Merlion, Marina Bay Sands and zoos, artifact/research-landmarks.md.
// A day is shown only where the source is high confidence; otherwise month and year, or the year.
import { CARDS as RAIL_CARDS } from "../facts-rail.mjs";

export type Ev = { id: string; at: number; date: string; text: string; where?: [number, number] };
export type Topic = { id: string; name: string; kind: "video" | "idea"; color: string; blurb: string; video?: { title: string; url: string | null }; focus?: [number, number]; events: Ev[] };
export const CARDS = RAIL_CARDS as [string, string, string][];

const y = (yr: number, m = 1, d = 15) => yr + (m - 1) / 12 + (d - 1) / 365;

export const TOPICS: Topic[] = [
  {
    id: "mrt", name: "MRT and LRT", kind: "video", color: "#d42e12", focus: [1.33, 103.85],
    video: { title: "The map that grew", url: null },
    blurb: "How Singapore's rail network grew from a 1967 planning study to over 180 stations, and what comes next.",
    events: [
      { id: "first", at: y(1987, 11, 7), date: "7 Nov 1987", text: "First passengers ride, Yio Chu Kang to Toa Payoh", where: [1.355, 103.848] },
      { id: "complete", at: y(1990, 7, 6), date: "Jul 1990", text: "The first system is complete: 67 km, 42 stations", where: [1.3386, 103.7058] },
      { id: "nel", at: y(2003, 6, 20), date: "20 Jun 2003", text: "North East Line, the first driverless MRT line", where: [1.3499, 103.8731] },
      { id: "loop", at: y(2026, 7, 12), date: "12 Jul 2026", text: "The Circle Line closes the loop", where: [1.2733, 103.8473] },
      { id: "tel5", at: y(2026, 12, 26), date: "Due 26 Dec 2026", text: "TEL5 and DTL3e due to open", where: [1.324, 103.956] },
    ],
  },
  {
    id: "merlion", name: "The Merlion", kind: "idea", color: "#9fb4c3", focus: [1.2868, 103.8545],
    blurb: "Half lion, half fish: a tourism emblem in 1964, an 8.6 m statue at the river mouth in 1972, a move across the water in 2002, and a 37 m giant on Sentosa that came and went.",
    events: [
      { id: "emblem", at: y(1964, 6), date: "1964", text: "The Merlion is created as the Tourist Promotion Board's emblem, designed by Alec Fraser-Brunner", where: [1.2873, 103.8534] },
      { id: "unveil", at: y(1972, 9, 15), date: "15 Sep 1972", text: "PM Lee Kuan Yew unveils the 8.6 m Merlion at the mouth of the Singapore River", where: [1.2873, 103.8534] },
      { id: "sentosa-open", at: y(1995, 6), date: "1995", text: "A 37 m Merlion, as tall as a 12-storey building, is completed on Sentosa", where: [1.2546, 103.8188] },
      { id: "moved", at: y(2002, 4, 23), date: "2002", text: "The Esplanade Bridge blocks its view, so the Merlion moves about 120 m to a new park", where: [1.2868, 103.8545] },
      { id: "lightning", at: y(2009, 2, 28), date: "28 Feb 2009", text: "Lightning strikes the Merlion during a heavy storm", where: [1.2868, 103.8545] },
      { id: "sentosa-closed", at: y(2019, 10, 20), date: "Oct 2019", text: "The Sentosa Merlion closes for good and is taken down", where: [1.2546, 103.8188] },
    ],
  },
  {
    id: "mbs", name: "Marina Bay Sands", kind: "idea", color: "#8296a8", focus: [1.2834, 103.8607],
    blurb: "Three towers and a 'ship' on top, built on land reclaimed from the sea from 1971. The SkyPark is about 340 m long and about 200 m up.",
    events: [
      { id: "reclaim", at: y(1971, 6), date: "1971", text: "Reclamation of Marina Bay begins", where: [1.2834, 103.8607] },
      { id: "reclaim-end", at: y(1994, 6), date: "1994", text: "The last 38 ha at Bayfront, the future resort site, is reclaimed", where: [1.2834, 103.8607] },
      { id: "open", at: y(2010, 4, 27), date: "Apr 2010", text: "Marina Bay Sands opens its first phase", where: [1.2834, 103.8607] },
      { id: "skypark", at: y(2010, 6, 23), date: "Jun 2010", text: "The SkyPark opens across the three towers", where: [1.2834, 103.8607] },
      { id: "grand", at: y(2011, 2, 17), date: "2011", text: "Grand opening, with the ArtScience Museum", where: [1.2861, 103.8592] },
      { id: "tower4-ground", at: y(2025, 7, 15), date: "Jul 2025", text: "Ground is broken for a fourth hotel tower", where: [1.2834, 103.8607] },
      { id: "tower4", at: y(2031, 3), date: "About 2031 (unconfirmed)", text: "The fourth tower is expected to open", where: [1.2834, 103.8607] },
    ],
  },
  {
    id: "airports", name: "Airports", kind: "idea", color: "#4f6278", focus: [1.3604, 103.93],
    blurb: "From RAF Seletar to Kallang, Paya Lebar, then Changi on reclaimed land, with its terminals, Jewel and a Terminal 5 still to come. Changi handled a record 69.98 million passengers in 2025 and has been named World's Best Airport by Skytrax 14 times.",
    events: [
      { id: "seletar-civil", at: y(1930, 2, 10), date: "Feb 1930", text: "The first civil flight lands at RAF Seletar, open since 1928", where: [1.4175, 103.8683] },
      { id: "kallang-open", at: y(1937, 6, 12), date: "12 Jun 1937", text: "Kallang Airport opens, by Governor Sir Shenton Thomas", where: [1.3074, 103.8736] },
      { id: "payalebar-open", at: y(1955, 8, 20), date: "20 Aug 1955", text: "Paya Lebar Airport opens; flights move from Kallang", where: [1.3603, 103.9094] },
      { id: "changi-ops", at: y(1981, 7, 1), date: "1 Jul 1981", text: "Changi Airport starts flights; Paya Lebar's last civil flights left the night before", where: [1.3627, 103.9895] },
      { id: "changi-official", at: y(1981, 12, 29), date: "29 Dec 1981", text: "Changi Airport is officially opened", where: [1.3627, 103.9895] },
      { id: "t2-open", at: y(1990, 11, 22), date: "22 Nov 1990", text: "Terminal 2 starts operations", where: [1.3538, 103.9888] },
      { id: "budget-open", at: y(2006, 3, 26), date: "26 Mar 2006", text: "The Budget Terminal opens, Asia's first for low-cost airlines", where: [1.3460, 103.9830] },
      { id: "t3-open", at: y(2008, 1, 9), date: "9 Jan 2008", text: "Terminal 3 starts operations", where: [1.3546, 103.9854] },
      { id: "budget-closed", at: y(2012, 9, 25), date: "25 Sep 2012", text: "The Budget Terminal closes to make way for Terminal 4", where: [1.3460, 103.9830] },
      { id: "t4-open", at: y(2017, 10, 31), date: "31 Oct 2017", text: "Terminal 4 starts operations", where: [1.3388, 103.9839] },
      { id: "seletar-2018", at: y(2018, 11, 19), date: "19 Nov 2018", text: "Seletar Airport's new passenger terminal opens", where: [1.4145, 103.8715] },
      { id: "jewel-open", at: y(2019, 4, 17), date: "17 Apr 2019", text: "Jewel opens, with the 40 m Rain Vortex inside", where: [1.3602, 103.9897] },
      { id: "t5-ground", at: y(2025, 5, 14), date: "14 May 2025", text: "Ground is broken for Terminal 5 at Changi East", where: [1.3330, 103.9959] },
      { id: "plab-move", at: y(2030, 1, 1), date: "From the 2030s", text: "Paya Lebar Air Base is to move out; a new town is planned on the site", where: [1.3603, 103.9094] },
      { id: "t5", at: y(2035, 6), date: "Planned mid-2030s", text: "Terminal 5 is due to open", where: [1.3330, 103.9959] },
    ],
  },
  {
    id: "zoos", name: "Zoos and wildlife parks", kind: "idea", color: "#5f9a4a", focus: [1.4043, 103.7930],
    blurb: "A pre-war private zoo in Punggol, a bird park in Jurong, a zoo in Mandai, the world's first nocturnal wildlife park, and the birds' move to Mandai.",
    events: [
      { id: "ponggol-open", at: y(1928, 6), date: "1928", text: "William Basapa opens a private zoo in Punggol", where: [1.41, 103.91] },
      { id: "ponggol-closed", at: y(1942, 1, 20), date: "Early 1942", text: "As war reaches Singapore, the Punggol zoo's animals are put down or released", where: [1.41, 103.91] },
      { id: "birdpark-open", at: y(1971, 1, 3), date: "3 Jan 1971", text: "Jurong Bird Park opens, the idea of Goh Keng Swee", where: [1.3181, 103.7072] },
      { id: "zoo-open", at: y(1973, 6, 27), date: "27 Jun 1973", text: "Singapore Zoo is opened by Goh Keng Swee", where: [1.4038, 103.7941] },
      { id: "nightsafari-open", at: y(1994, 5, 26), date: "26 May 1994", text: "Night Safari opens, the world's first nocturnal wildlife park", where: [1.4023, 103.7879] },
      { id: "panda", at: y(2012, 11, 28), date: "28 Nov 2012", text: "Giant Panda Forest opens, River Safari's first attraction", where: [1.4043, 103.7898] },
      { id: "riversafari-open", at: y(2013, 4, 3), date: "Apr 2013", text: "River Safari opens to the public", where: [1.4043, 103.7898] },
      { id: "rename", at: y(2021, 10, 13), date: "13 Oct 2021", text: "River Safari is renamed River Wonders", where: [1.4043, 103.7898] },
      { id: "birdpark-closed", at: y(2023, 1, 3), date: "3 Jan 2023", text: "Jurong Bird Park closes on its 52nd birthday", where: [1.3181, 103.7072] },
      { id: "birdparadise-open", at: y(2023, 5, 8), date: "8 May 2023", text: "Bird Paradise opens in Mandai, the birds' new home", where: [1.4070, 103.7812] },
      { id: "rainforest-open", at: y(2025, 3, 12), date: "12 Mar 2025", text: "Rainforest Wild Asia opens", where: [1.4043, 103.7930] },
      { id: "east-open", at: y(2026, 5, 29), date: "29 May 2026", text: "Rainforest Wild Adventure East opens, the last step of a 10-year plan for Mandai", where: [1.4043, 103.7930] },
    ],
  },
];
