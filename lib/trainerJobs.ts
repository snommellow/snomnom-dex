// What every named trainer does, checked by hand against two wikis (Poképédia and Pokémon Fandom).
// Only one of them has Harrington, Youssef, Billy and O'Nare; neither says anything about Ress or Sprout Tower's Li.
// One line each: Name | Job @ where # games; next job. Without games it holds for all the games they are in.
export type JobKind = "gym" | "elite" | "champion" | "player" | "rival" | "professor" | "villain" | "battle" | "trial" | "other";
export interface Job { title: string; at?: string; games?: string[]; kind: JobKind }

const TABLE = `
Brock | Gym Leader @ Pewter City
Misty | Gym Leader @ Cerulean City
Lt. Surge | Gym Leader @ Vermilion City
Erika | Gym Leader @ Celadon City
Koga | Gym Leader @ Fuchsia City # RB,Y,FRLG,LGPE; Elite Four @ Johto # GS,C,HGSS
Sabrina | Gym Leader @ Saffron City; Actress @ Pokéstar Studios # B2W2
Blaine | Gym Leader @ Cinnabar Island
Giovanni | Gym Leader @ Viridian City # RB,Y,FRLG,LGPE; Boss of Team Rocket; Boss of Team Rainbow Rocket # USUM
Lorelei | Elite Four @ Kanto
Bruno | Elite Four @ Kanto # RB,Y,FRLG,LGPE; Elite Four @ Johto # GS,C,HGSS
Agatha | Elite Four @ Kanto
Lance | Elite Four @ Kanto # RB,Y,FRLG,LGPE; Champion @ Johto # GS,C,HGSS
Trace | Rival; Champion @ Kanto
Red | Player # RB,Y,FRLG; Champion of the past # GS,C,HGSS; Battle Legend @ Battle Tree # SM,USUM
Leaf | Player # FRLG
Chase | Player
Elaine | Player
Blue | Rival # RB,Y,FRLG; Champion @ Kanto # RB,Y,FRLG; Gym Leader @ Viridian City # GS,C,HGSS,LGPE; Battle Legend @ Battle Tree # SM,USUM
Green | Challenger @ Cerulean Cave # LGPE
Professor Oak | Pokémon Professor @ Pallet Town
Bill | Inventor of the PC Storage System
Mr. Fuji | Caretaker of the Pokémon House @ Lavender Town
Daisy Oak | Blue's older sister @ Pallet Town
Copycat | Mimic @ Saffron City
Koichi | Karate Master of the Fighting Dojo @ Saffron City # RB,Y,FRLG,LGPE; Karate King @ Mt. Mortar # GS,C,HGSS
Janine | Gym Leader @ Fuchsia City
Jessie | Team Rocket agent
James | Team Rocket agent
Domino | Team Rocket agent
Professor Ivy | Pokémon Professor @ Valencia Island
Gideon | Team Rocket scientist @ Sevii Islands
Selphy | Lady @ Resort Gorgeous
Celio | Engineer of the Pokémon Network Machine @ One Island
Officer Jenny | Police officer
Nurse Joy | Pokémon Center nurse
Baoba | Safari Zone warden @ Fuchsia City
Primo | TV host
Falkner | Gym Leader @ Violet City
Bugsy | Gym Leader @ Azalea Town
Whitney | Gym Leader @ Goldenrod City
Morty | Gym Leader @ Ecruteak City
Chuck | Gym Leader @ Cianwood City
Jasmine | Gym Leader @ Olivine City
Pryce | Gym Leader @ Mahogany Town
Clair | Gym Leader @ Blackthorn City
Will | Elite Four @ Johto
Karen | Elite Four @ Johto
Ethan | Player; Friend # HGSS
Lyra | Player; Friend
Kris | Player
Silver | Rival
Professor Elm | Pokémon Professor @ New Bark Town
Ariana | Team Rocket Executive
Proton | Team Rocket Executive
Petrel | Team Rocket Executive
Archer | Team Rocket Executive
Eusine | Suicune researcher
Mr. Pokémon | Collector and researcher @ Route 30
Kurt | Poké Ball maker @ Azalea Town
Li | Elder of Sprout Tower @ Violet City
Cal | Trainer @ Trainer House, Viridian City
Carrie | Trainer @ Goldenrod City
DJ Mary | Radio host @ Goldenrod City
Roxanne | Gym Leader @ Rustboro City
Brawly | Gym Leader @ Dewford Town
Wattson | Gym Leader @ Mauville City
Flannery | Gym Leader @ Lavaridge Town
Norman | Gym Leader @ Petalburg City
Winona | Gym Leader @ Fortree City
Tate | Gym Leader @ Mossdeep City
Liza | Gym Leader @ Mossdeep City
Wallace | Gym Leader @ Sootopolis City # RS,ORAS; Champion @ Hoenn # E
Juan | Gym Leader @ Sootopolis City
Sidney | Elite Four @ Hoenn
Phoebe | Elite Four @ Hoenn
Glacia | Elite Four @ Hoenn
Drake | Elite Four @ Hoenn
Steven | Champion @ Hoenn # RS,ORAS; Stone collector @ Mossdeep City # E,HGSS
May | Player; Rival
Brendan | Player; Rival
Professor Birch | Pokémon Professor @ Littleroot Town
Archie | Leader of Team Aqua # RS,E,ORAS; Team Rainbow Rocket boss # USUM
Maxie | Leader of Team Magma # RS,E,ORAS; Team Rainbow Rocket boss # USUM
Matt | Team Aqua Admin
Shelly | Team Aqua Admin
Tabitha | Team Magma Admin
Courtney | Team Magma Admin
Wally | Rival # RS,E,ORAS; Trainer @ Battle Tree # SM,USUM
Mr. Briney | Retired sailor @ Route 104
Mr. Stone | President of the Devon Corporation @ Rustboro City
Zinnia | Lorekeeper of the Draconid people @ Meteor Falls
Lisia | Contest star
Lanette | Developer of Hoenn's Storage System @ Route 114
Brigette | Developer of Pokémon Box and Pokémon Bank
Professor Cozmo | Meteorite researcher @ Fallarbor Town
Scott | Owner of the Battle Frontier
Anabel | Salon Maiden, Frontier Brain @ Battle Tower # E; International Police chief # SM,USUM
Noland | Factory Head, Frontier Brain @ Battle Factory
Greta | Arena Tycoon, Frontier Brain @ Battle Arena
Tucker | Dome Ace, Frontier Brain @ Battle Dome
Lucy | Pike Queen, Frontier Brain @ Battle Pike
Spenser | Palace Maven, Frontier Brain @ Battle Palace
Brandon | Pyramid King, Frontier Brain @ Battle Pyramid
Gabby and Ty | TV interviewers
Aarune | Secret Base expert
Rydel | Bike shop owner @ Mauville City
Wanda | Wally's cousin @ Verdanturf Town
Winstrate Family | Family of Trainers @ Route 111
Roark | Gym Leader @ Oreburgh City
Gardenia | Gym Leader @ Eterna City
Maylene | Gym Leader @ Veilstone City
Crasher Wake | Gym Leader @ Pastoria City
Fantina | Gym Leader @ Hearthome City
Byron | Gym Leader @ Canalave City
Candice | Gym Leader @ Snowpoint City
Volkner | Gym Leader @ Sunyshore City
Aaron | Elite Four @ Sinnoh
Bertha | Elite Four @ Sinnoh
Flint | Elite Four @ Sinnoh
Lucian | Elite Four @ Sinnoh
Cynthia | Champion @ Sinnoh # DP,Pt,BDSP; Trainer @ Undella Town # BW,B2W2; Trainer @ Battle Tree # SM
Dawn | Player; Professor Rowan's assistant
Lucas | Player; Professor Rowan's assistant
Barry | Rival
Professor Rowan | Pokémon Professor @ Sandgem Town
Cyrus | Leader of Team Galactic # DP,Pt,BDSP; Team Rainbow Rocket boss # USUM
Mars | Team Galactic Commander
Jupiter | Team Galactic Commander
Saturn | Team Galactic Commander
Charon | Team Galactic Commander and scientist
Looker | International Police officer
Cheryl | Partner Trainer @ Eterna Forest
Buck | Partner Trainer @ Stark Mountain
Marley | Partner Trainer @ Victory Road
Riley | Partner Trainer @ Iron Island
Mira | Partner Trainer @ Wayward Cave
Felicity | Lottery clerk @ Jubilife TV
Roseanne | Professor Rowan's assistant
Bebe | Sinnoh's Storage System administrator @ Hearthome City
Palmer | Tower Tycoon, Frontier Brain @ Battle Tower
Argenta | Hall Matron, Frontier Brain @ Battle Hall
Dahlia | Arcade Star, Frontier Brain @ Battle Arcade
Darach | Castle Valet, Frontier Brain @ Battle Castle
Thorton | Factory Head, Frontier Brain @ Battle Factory
Akari | Player; Survey Corps member
Rei | Player; Survey Corps member
Zisu | Captain of the Security Corps
Cyllene | Captain of the Survey Corps
Kamado | Commander of the Galaxy Team
Beni | Chef of the Wallflower @ Jubilife Village
Pesselle | Leader of the Medical Corps
Sanqua | Leader of the Construction Corps
Tao Hua | Captain of the Supply Corps
Colza | Leader of the Agriculture Corps
Rye | Agriculture Corps member
Ress | Galaxy Team member
Choy | Clothier @ Jubilife Village
Professor Laventon | Pokémon Professor
Adaman | Leader of the Diamond Clan
Irida | Leader of the Pearl Clan
Mai | Warden of Wyrdeer
Arezu | Warden of Lilligant
Lian | Warden of Kleavor
Iscan | Warden of Basculegion
Calaba | Warden of Ursaluna
Palina | Warden of Arcanine
Melli | Warden of Electrode
Sabi | Warden of Braviary
Gaeric | Warden of Avalugg
Ginter | Head of the Ginkgo Guild
Volo | Ginkgo Guild merchant
Cogita | Keeper of the old legends @ Ancient Retreat
Charm | Miss Fortune sister, bandit
Clover | Miss Fortune sister, bandit
Coin | Miss Fortune sister, bandit
Cilan | Gym Leader @ Striaton City # BW; Restaurant owner @ Striaton City # B2W2
Chili | Gym Leader @ Striaton City # BW; Restaurant owner @ Striaton City # B2W2
Cress | Gym Leader @ Striaton City # BW; Restaurant owner @ Striaton City # B2W2
Lenora | Gym Leader @ Nacrene City # BW; Museum director @ Nacrene City
Burgh | Gym Leader @ Castelia City
Elesa | Gym Leader @ Nimbasa City; Model
Clay | Gym Leader @ Driftveil City
Skyla | Gym Leader @ Mistralton City
Brycen | Gym Leader @ Icirrus City # BW; Actor @ Pokéstar Studios # B2W2
Drayden | Gym Leader @ Opelucid City; Mayor @ Opelucid City
Roxie | Gym Leader @ Virbank City
Marlon | Gym Leader @ Humilau City
Shauntal | Elite Four @ Unova
Marshal | Elite Four @ Unova
Grimsley | Elite Four @ Unova # BW,B2W2; Traveler @ Alola # SM,USUM
Caitlin | Lady of the Battle Castle @ Battle Frontier # Pt,HGSS; Elite Four @ Unova # BW,B2W2
Alder | Champion @ Unova # BW; Teacher @ Floccesy Town # B2W2
Iris | Gym Leader @ Opelucid City # BW; Champion @ Unova # B2W2
Rosa | Player
Nate | Player
Hilda | Player
Hilbert | Player
Cheren | Rival # BW; Gym Leader @ Aspertia City # B2W2
Bianca | Rival # BW; Professor Juniper's assistant # B2W2
Hugh | Rival
Benga | Trainer @ Black Tower and White Treehollow
Emmet | Subway Boss @ Battle Subway
Ingo | Subway Boss @ Battle Subway # BW,B2W2; Warden of Sneasler @ Hisui # LA
Professor Juniper | Pokémon Professor @ Nuvema Town
Cedric Juniper | Pokémon Professor
Ghetsis | Leader of Team Plasma # BW,B2W2; Team Rainbow Rocket boss # USUM
N | King of Team Plasma # BW; Trainer # B2W2
Colress | Team Plasma scientist and boss # B2W2; Researcher # SM,USUM
Anthea | N's foster sister, Team Plasma
Concordia | N's foster sister, Team Plasma
Zinzolin | Team Plasma Sage
Rood | Team Plasma Sage
Gorm | Team Plasma Sage
Bronius | Team Plasma Sage
Ryoku | Team Plasma Sage
Giallo | Team Plasma Sage
Shadow Triad | Ghetsis's ninja, Team Plasma
Fennel | Dream World scientist @ Striaton City
Amanita | Developer of Unova's Storage System
Charles | Motorcyclist @ Route 5
Yancy | Singer and actress
Curtis | Singer and actor
Viola | Gym Leader @ Santalune City; Photographer
Grant | Gym Leader @ Cyllage City
Korrina | Gym Leader @ Shalour City; Mega Evolution Successor
Ramos | Gym Leader @ Coumarine City
Clemont | Gym Leader @ Lumiose City
Valerie | Gym Leader @ Laverre City
Olympia | Gym Leader @ Anistar City
Wulfric | Gym Leader @ Snowbelle City
Malva | Elite Four @ Kalos; Newscaster, secretly Team Flare
Siebold | Elite Four @ Kalos; Chef
Wikstrom | Elite Four @ Kalos
Drasna | Elite Four @ Kalos
Diantha | Champion @ Kalos; Actress
Serena | Player; Rival
Calem | Player; Rival
Shauna | Friend and rival
Tierno | Friend and rival
Trevor | Friend and rival
Professor Sycamore | Pokémon Professor @ Lumiose City
Lysandre | Leader of Team Flare # XY; Team Rainbow Rocket boss # USUM
Xerosic | Team Flare head scientist
Aliana | Team Flare scientist
Celosia | Team Flare scientist
Bryony | Team Flare scientist
Mable | Team Flare scientist # XY; Runs the Pokémon Research Lab @ Lumiose City # LZA
AZ | King of ancient Kalos; Owner of Hotel Z @ Lumiose City # LZA
Bonnie | Clemont's little sister
Alexa | Journalist @ Lumiose City
Gurkinn | Mega Evolution guru @ Shalour City
Phil the Photo Guy | Photographer
Mr. Bonding | O-Power expert
Dana | Battle Chatelaine @ Battle Maison
Nita | Battle Chatelaine @ Battle Maison
Morgan | Battle Chatelaine @ Battle Maison
Evelyn | Battle Chatelaine @ Battle Maison
Cassius | Kalos's Storage System administrator @ Camphrier Town
Emma | Looker's assistant # XY; Detective @ Lumiose City # LZA
Sina | Professor Sycamore's assistant
Dexio | Professor Sycamore's assistant
Chalmers | Servant @ Parfum Palace
Inver | Trainer of Inverse Battles
Harmony | Player
Paxton | Player
Urbain | Rival, Team MZ
Taunie | Rival, Team MZ
Naveen | Team MZ member
Lida | Team MZ member
Jacinthe | Leader of the Society of Battle Connoisseurs
Lebanne | Second of the Society of Battle Connoisseurs
Canari | Leader of DYN4MO, streamer
Tarragon | DYN4MO founding member
Mani | DYN4MO member
Corbeau | Boss of the Rust Syndicate
Philippe | Second of the Rust Syndicate
Ivor | Leader of the Fist of Justice
Gwynn | Fist of Justice member
Josée | Fist of Justice member
Grisham | Boss of Team Flare Nouveau
Griselle | Team Flare Nouveau member
Jett | President of Quasartico Inc.
Vinnie | Jett's secretary, Quasartico Inc.
Ansha | Hoopa's companion
Andi | Hiker @ Lumiose City
Asami | Trainer @ Lumiose City
Zach | Taxi driver @ Lumiose City
Xavi | Grade-schooler @ Lumiose City
Yvon | Office worker @ Lumiose City
Rintaro | Waiter @ Lumiose City
Elio | Player
Selene | Player
Hau | Rival
Gladion | Rival; Team Skull enforcer; Aether Foundation president # SM
Lillie | Professor Kukui's assistant; Trainer # USUM
Ilima | Trial Captain @ Melemele Island
Lana | Trial Captain @ Akala Island
Kiawe | Trial Captain @ Akala Island
Mallow | Trial Captain @ Akala Island
Sophocles | Trial Captain @ Ula'ula Island
Acerola | Trial Captain @ Ula'ula Island; Elite Four @ Alola
Mina | Trial Captain @ Poni Island # SM,USUM; Painter
Hala | Island Kahuna @ Melemele Island; Elite Four @ Alola # SM
Olivia | Island Kahuna @ Akala Island; Elite Four @ Alola
Nanu | Island Kahuna @ Ula'ula Island
Hapu | Island Kahuna @ Poni Island
Kahili | Elite Four @ Alola; Golfer
Molayne | Elite Four @ Alola # USUM; Head of the observatory @ Hokulani Observatory
Professor Kukui | Pokémon Professor @ Route 1; Champion's challenger @ Pokémon League; The Masked Royal @ Battle Royal Dome
Professor Burnet | Dimensional Research Lab professor @ Heahea City
Samson Oak | Regional form researcher
Guzma | Boss of Team Skull
Plumeria | Team Skull Admin
Lusamine | President of the Aether Foundation
Faba | Aether Foundation branch chief
Wicke | Aether Foundation assistant branch chief
Mohn | Caretaker of Poké Pelago
Ryuki | Trainer and rock star
Harper and Sarah | Lana's little sisters
Dulse | Ultra Recon Squad member
Zossie | Ultra Recon Squad member
Soliera | Ultra Recon Squad member
Phyco | Ultra Recon Squad captain
Milo | Gym Leader @ Turffield
Nessa | Gym Leader @ Hulbury
Kabu | Gym Leader @ Motostoke
Bea | Gym Leader @ Stow-on-Side
Allister | Gym Leader @ Stow-on-Side
Opal | Gym Leader @ Ballonlea
Gordie | Gym Leader @ Circhester
Melony | Gym Leader @ Circhester
Piers | Gym Leader @ Spikemuth
Raihan | Gym Leader @ Hammerlocke
Leon | Champion @ Galar; Owner of the Battle Tower @ Wyndon
Gloria | Player
Victor | Player
Hop | Rival; Sonia's assistant
Marnie | Rival; Gym Leader @ Spikemuth
Bede | Rival; Gym Leader @ Ballonlea
Professor Magnolia | Pokémon Professor
Sonia | Professor Magnolia's assistant; Pokémon Professor
Rose | Chairman of the Galar League; President of Macro Cosmos
Oleana | Vice president of Macro Cosmos
Peony | Expedition leader @ Crown Tundra; Former Champion and Gym Leader
Peonia | Peony's daughter @ Crown Tundra
Klara | Rival @ Isle of Armor
Avery | Rival @ Isle of Armor
Mustard | Master of the dojo @ Isle of Armor; Former Champion
Honey | Matron of the dojo @ Isle of Armor
Hyde | Inventor @ Isle of Armor
Sordward | Self-proclaimed king
Shielbert | Self-proclaimed king
Cara Liss | Fossil scientist @ Route 6
Ball Guy | League mascot
Jack | Pokémon Center staff
Katy | Gym Leader @ Cortondo
Brassius | Gym Leader @ Artazon
Iono | Gym Leader @ Levincia; Streamer
Kofu | Gym Leader @ Cascarrafa; Chef
Larry | Gym Leader @ Medali; Elite Four @ Paldea
Ryme | Gym Leader @ Montenevera; Rapper
Tulip | Gym Leader @ Alfornada; Make-up artist
Grusha | Gym Leader @ Glaseado Mountain
Rika | Elite Four @ Paldea
Poppy | Elite Four @ Paldea
Hassel | Elite Four @ Paldea; Art teacher
Geeta | Top Champion @ Paldea; Chairwoman of the Pokémon League
Florian | Player
Juliana | Player
Nemona | Rival; Champion-rank student
Arven | Student and rival
Penny | Student; Big boss of Team Star, as Cassiopeia
Clavell | Director of the academy; Student in disguise, as Clive
Jacq | Biology teacher
Tyme | Math teacher; Former Gym Leader
Dendra | Battle studies teacher
Miriam | School nurse
Raifort | History teacher
Saguaro | Home economics teacher
Salvatore | Languages teacher
Giacomo | Boss of Team Star's Dark crew
Mela | Boss of Team Star's Fire crew
Atticus | Boss of Team Star's Poison crew
Ortega | Boss of Team Star's Fairy crew
Eri | Boss of Team Star's Fighting crew
Carmen | Team Star Grunt
Youssef | Student and Atticus's friend
Kieran | Rival; Blueberry Academy League Champion
Carmine | Rival
Drayton | Blueberry Academy Elite Four
Crispin | Blueberry Academy Elite Four
Amarys | Blueberry Academy Elite Four
Lacey | Blueberry Academy Elite Four
Briar | Teacher @ Blueberry Academy
Cyrano | Director @ Blueberry Academy
Perrin | Photographer @ Kitakami
Yukito and Hideko | Kieran and Carmine's grandparents @ Mossui Town
Billy | Influencer @ Kitakami
O'Nare | Influencer @ Kitakami
Harrington | Ortega's piano teacher; Former director of the academy
Professor Sada | Pokémon Professor @ Area Zero
Professor Turo | Pokémon Professor @ Area Zero
Snacksworth | Herba Mystica collector
MC Sledge | Host of the Gym @ Montenevera
Blanche | Leader of Team Mystic
Candela | Leader of Team Valor
Spark | Leader of Team Instinct
Professor Willow | Pokémon Professor
Arlo | Team GO Rocket Leader
Cliff | Team GO Rocket Leader
Sierra | Team GO Rocket Leader
`;

const VILLAINS = /Team (Rocket|Aqua|Magma|Galactic|Plasma|Flare|Skull|Star|Rainbow Rocket|GO Rocket)|Aether Foundation|Macro Cosmos|Chairman of|Rust Syndicate|bandit|Self-proclaimed/;
function kindOf(title: string): JobKind {
  if (/^Gym Leader|Former Gym Leader|Karate Master/.test(title)) return "gym";
  if (/Elite Four/.test(title)) return "elite";
  if (/^(Top )?Champion$|Former Champion|Champion of/.test(title)) return "champion";
  if (title === "Player") return "player";
  if (VILLAINS.test(title)) return "villain";
  if (/rival/i.test(title)) return "rival";
  if (/Professor$|Lab professor/.test(title)) return "professor";
  if (/Frontier|Battle Castle|Chatelaine|Subway Boss|Battle Legend/.test(title)) return "battle";
  if (/Kahuna|Trial Captain|^Warden|Clan$/.test(title)) return "trial";
  return "other";
}

export const JOBS: ReadonlyMap<string, Job[]> = new Map(TABLE.trim().split("\n").map((line) => {
  const [name, jobs] = line.split(" | ");
  return [name, jobs.split("; ").map((job) => {
    const [text, games] = job.split(" # "), [title, at] = text.split(" @ ");
    return { title, ...(at ? { at } : {}), ...(games ? { games: games.trim().split(",") } : {}), kind: kindOf(title) };
  })];
}));

/** Named in the games, and on both wikis, but not in the card list. */
export const ALSO: Record<string, string[]> = {
  Kanto: ["Officer Jenny", "Nurse Joy", "Baoba", "Primo"], Johto: ["DJ Mary"], Hoenn: ["Rydel", "Wanda", "Brigette"],
  Hisui: ["Ginter", "Pesselle", "Sanqua", "Tao Hua", "Colza", "Rye"], Unova: ["Amanita", "Yancy", "Curtis"],
  Kalos: ["Alexa", "Gurkinn", "Phil the Photo Guy", "Mr. Bonding"], Galar: ["Ball Guy", "Hyde", "Jack"], Paldea: ["Snacksworth", "MC Sledge"],
  "Pokémon GO": ["Arlo", "Cliff", "Sierra"],
};

// Who belongs to whom, only where the games say so: what the second is to the first; what the first is to the second.
const TIES = `
Koga > Janine: daughter; father
Giovanni > Silver: son; father
Lance > Clair: cousin; cousin
Blue > Daisy Oak: sister; brother
Blue > Professor Oak: grandfather; grandson
Daisy Oak > Professor Oak: grandfather; granddaughter
Professor Oak > Samson Oak: cousin; cousin
Steven > Mr. Stone: father; son
Wallace > Lisia: niece; uncle
Wally > Wanda: cousin; cousin
Lanette > Brigette: sister; sister
Tate > Liza: twin sister; twin brother
Roark > Byron: father; son
Barry > Palmer: father; son
Professor Rowan > Kamado: ancestor; descendant
Cilan > Chili: brother; brother
Cilan > Cress: brother; brother
Chili > Cress: brother; brother
Drayden > Iris: adopted daughter; adoptive father
Drayden > Drayton: grandson; grandfather
Clay > Lacey: daughter; father
Alder > Benga: grandson; grandfather
Ingo > Emmet: twin brother; twin brother
Professor Juniper > Cedric Juniper: father; daughter
Ghetsis > N: adopted son; adoptive father
N > Anthea: foster sister; foster brother
N > Concordia: foster sister; foster brother
Fennel > Amanita: sister; sister
Viola > Alexa: sister; sister
Korrina > Gurkinn: grandfather; granddaughter
Clemont > Bonnie: sister; brother
Diantha > Ansha: daughter; mother
Nita > Evelyn: sister; sister
Nita > Dana: sister; sister
Nita > Morgan: sister; sister
Evelyn > Dana: sister; sister
Evelyn > Morgan: sister; sister
Dana > Morgan: sister; sister
Ivor > Gwynn: sister; brother
Tarragon > Canari: granddaughter; grandfather
Jett > Urbain: grandson; grandmother
Jett > Taunie: granddaughter; grandmother
Tierno > Lida: stepsister; stepbrother
Molayne > Sophocles: cousin; cousin
Lana > Harper and Sarah: sisters; sister
Hala > Hau: grandson; grandfather
Nanu > Acerola: niece; uncle
Professor Kukui > Professor Burnet: wife; husband
Lusamine > Mohn: husband; wife
Lusamine > Gladion: son; mother
Lusamine > Lillie: daughter; mother
Mohn > Gladion: son; father
Mohn > Lillie: daughter; father
Gladion > Lillie: sister; brother
Melony > Gordie: son; mother
Piers > Marnie: sister; brother
Leon > Hop: brother; brother
Professor Magnolia > Sonia: granddaughter; grandmother
Rose > Peony: brother; brother
Peony > Peonia: daughter; father
Rose > Peonia: niece; uncle
Sordward > Shielbert: brother; brother
Mustard > Honey: wife; husband
Mustard > Hyde: son; father
Honey > Hyde: son; mother
Tyme > Ryme: sister; sister
Arven > Professor Sada: mother in Scarlet; son
Arven > Professor Turo: father in Violet; son
Kieran > Carmine: sister; brother
Yukito and Hideko > Kieran: grandson; grandparents
Yukito and Hideko > Carmine: granddaughter; grandparents
Billy > O'Nare: partner; partner
`;
export const FAMILY: ReadonlyMap<string, [name: string, as: string][]> = (() => {
  const all = new Map<string, [string, string][]>(), add = (of: string, who: string, as: string) => all.set(of, [...(all.get(of) ?? []), [who, as]]);
  for (const line of TIES.trim().split("\n")) {
    const [, a, b, there, back] = line.match(/^(.+) > (.+): (.+); (.+)$/)!;
    add(a, b, there); add(b, a, back);
  }
  return all;
})();

/** Where they come from, when that isn't what Fandom's page starts with, or the two wikis don't agree (null). */
export const HOMES: Record<string, string | null> = {
  "Lt. Surge": null, "Mr. Fuji": null, Brawly: null, Norman: "Olivine City, Johto", May: "Olivine City, Johto", Brendan: "Olivine City, Johto", Dawn: "Twinleaf Town, Sinnoh", Lucas: "Twinleaf Town, Sinnoh",
  Iris: "Village of Dragons", Scott: "Kanto", Elio: "Kanto", Selene: "Kanto", Lillie: null, Riley: null, Sonia: null, Nemona: null, Valerie: "Johto", Kabu: "Hoenn", Caitlin: "Sinnoh", "Professor Burnet": "Unova",
  "Professor Laventon": "Galar", Cyllene: "Hoenn", Penny: "Galar", Perrin: "Sinnoh", Lida: "Hoenn", Aarune: "Unova", "Professor Ivy": null, "Mr. Bonding": null, "Professor Kukui": null, Guzma: null, Jacinthe: "Lumiose City, Kalos",
};
