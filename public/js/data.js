/* Answer sets. Each set has six lines, from tier 1 (obvious) to tier 6 (deep cut).
   "Name/alias/alias" lists accepted alternatives. Rarity is an editorial estimate.
   noun: used in prompts, "Name <noun>". words:false turns off spelling-based variants. */
(function (root) {
  const SETS = [
    { id: 'africa', topic: 'Places', noun: 'a country in Africa', tiers: `
Egypt, South Africa, Nigeria, Kenya, Morocco
Ethiopia, Ghana, Algeria, Madagascar, Tanzania, Somalia, Libya, Uganda
Tunisia, Sudan, Zimbabwe, Senegal, Rwanda, Cameroon, Democratic Republic of the Congo/DRC/DR Congo/Congo Kinshasa, Ivory Coast/Cote d'Ivoire
Angola, Mali, Zambia, Namibia, Botswana, Mozambique, Chad, Niger, Liberia, Sierra Leone, South Sudan, Republic of the Congo/Congo/Congo Brazzaville
Gambia/The Gambia, Malawi, Mauritius, Seychelles, Eritrea, Gabon, Guinea, Burkina Faso, Togo, Benin, Burundi, Mauritania
Lesotho, Eswatini/Swaziland, Djibouti, Comoros, Cape Verde/Cabo Verde, Equatorial Guinea, Guinea-Bissau, Sao Tome and Principe/Sao Tome` },
    { id: 'asia', topic: 'Places', noun: 'a country in Asia', tiers: `
China, Japan, India
South Korea/Korea, Thailand, Vietnam, Indonesia, Pakistan, Philippines, Saudi Arabia
Iran, Iraq, Singapore, Malaysia, Israel, Afghanistan, North Korea, Turkey/Turkiye, United Arab Emirates/UAE
Bangladesh, Nepal, Sri Lanka, Cambodia, Syria, Qatar, Mongolia, Lebanon, Jordan, Yemen
Kazakhstan, Laos, Myanmar/Burma, Kuwait, Oman, Bahrain, Uzbekistan, Maldives, Georgia, Armenia
Kyrgyzstan, Tajikistan, Turkmenistan, Bhutan, Brunei, Timor-Leste/East Timor, Azerbaijan` },
    { id: 'europe', topic: 'Places', noun: 'a country in Europe', tiers: `
France, Germany, Spain, Italy, United Kingdom/UK/Great Britain/Britain
Portugal, Greece, Ireland, Sweden, Poland, Netherlands/Holland, Switzerland, Norway, Russia
Belgium, Austria, Denmark, Finland, Ukraine, Iceland, Hungary, Czechia/Czech Republic
Croatia, Romania, Bulgaria, Serbia, Scotland, Wales, England, Vatican City/Vatican/Holy See
Slovakia, Slovenia, Albania, Estonia, Latvia, Lithuania, Belarus, Malta, Luxembourg, Monaco, Cyprus
Moldova, North Macedonia/Macedonia, Montenegro, Bosnia and Herzegovina/Bosnia, Andorra, San Marino, Liechtenstein, Kosovo` },
    { id: 'americas', topic: 'Places', noun: 'a country in the Americas', tiers: `
United States/USA/US/America/United States of America, Canada, Mexico, Brazil
Argentina, Colombia, Peru, Chile, Cuba, Jamaica
Venezuela, Costa Rica, Panama, Ecuador, Bolivia, Dominican Republic, Haiti
Uruguay, Paraguay, Guatemala, Honduras, Nicaragua, El Salvador, Bahamas/The Bahamas
Belize, Barbados, Trinidad and Tobago/Trinidad, Guyana, Suriname, Grenada
Saint Lucia/St Lucia, Dominica, Antigua and Barbuda/Antigua, Saint Kitts and Nevis/St Kitts and Nevis/St Kitts, Saint Vincent and the Grenadines/St Vincent and the Grenadines/St Vincent` },
    { id: 'states', topic: 'Places', noun: 'a US state', tiers: `
California, Texas, New York, Florida
Alaska, Hawaii, Washington, Nevada, Arizona, Illinois, Colorado, Georgia
Ohio, Michigan, Oregon, Virginia, Massachusetts, New Jersey, Pennsylvania, Utah, North Carolina, Tennessee
Louisiana, Alabama, Minnesota, Kansas, Maine, Montana, Wisconsin, South Carolina, New Mexico, Indiana, Maryland, Kentucky
Idaho, Iowa, Oklahoma, Missouri, Mississippi, Wyoming, Vermont, Connecticut, North Dakota, Nebraska
Arkansas, Delaware, Rhode Island, New Hampshire, West Virginia, South Dakota` },
    { id: 'statecaps', topic: 'Places', noun: 'a US state capital', tiers: `
Austin, Boston, Sacramento, Phoenix
Denver, Atlanta, Honolulu, Nashville, Salt Lake City
Albany, Indianapolis, Columbus, Richmond, Tallahassee, Oklahoma City, Santa Fe
Juneau, Raleigh, Baton Rouge, Little Rock, Olympia, Springfield, Trenton, Annapolis, Saint Paul/St Paul
Harrisburg, Boise, Des Moines, Lansing, Madison, Charleston, Lincoln, Columbia, Salem, Hartford, Providence, Montgomery, Topeka
Montpelier, Pierre, Bismarck, Helena, Cheyenne, Concord, Augusta, Dover, Frankfort, Jefferson City, Carson City, Jackson` },
    { id: 'eurocaps', topic: 'Places', noun: 'a European capital city', tiers: `
London, Paris, Rome, Madrid, Berlin
Dublin, Athens, Lisbon, Vienna, Amsterdam, Moscow
Stockholm, Oslo, Copenhagen, Brussels, Prague, Budapest, Warsaw, Kyiv/Kiev, Helsinki
Reykjavik, Edinburgh, Bern/Berne, Bucharest, Belgrade, Zagreb, Cardiff
Sofia, Sarajevo, Bratislava, Riga, Tallinn, Vilnius, Minsk, Luxembourg/Luxembourg City, Valletta, Nicosia, Monaco
Ljubljana, Tirana, Skopje, Podgorica, Chisinau, Pristina, Vaduz, Andorra la Vella, San Marino` },
    { id: 'usparks', topic: 'Places', noun: 'a US national park', tiers: `
Yellowstone, Yosemite, Grand Canyon
Zion, Everglades, Glacier, Rocky Mountain, Joshua Tree
Great Smoky Mountains/Smoky Mountains, Acadia, Death Valley, Sequoia, Arches, Olympic, Grand Teton
Bryce Canyon, Denali, Mount Rainier, Badlands, Redwood, Shenandoah, Big Bend, Carlsbad Caverns, Mammoth Cave
Crater Lake, Canyonlands, Mesa Verde, Saguaro, White Sands, Hot Springs, Haleakala, Hawaii Volcanoes, Petrified Forest, Capitol Reef, Kings Canyon, Biscayne, Dry Tortugas, Indiana Dunes, Gateway Arch, New River Gorge, Kenai Fjords, North Cascades, Glacier Bay, Cuyahoga Valley, Channel Islands
Isle Royale, Voyageurs, Congaree, Great Basin, Lassen Volcanic, Pinnacles, Theodore Roosevelt, Wind Cave, Guadalupe Mountains, Black Canyon of the Gunnison/Black Canyon, Great Sand Dunes, Gates of the Arctic, Katmai, Kobuk Valley, Lake Clark, Wrangell-St Elias/Wrangell-Saint Elias, Virgin Islands, American Samoa/National Park of American Samoa` },
    { id: 'olympics', topic: 'Sport', noun: 'a city that has hosted a Summer or Winter Olympics', tiers: `
London, Paris, Los Angeles, Tokyo
Rio de Janeiro/Rio, Athens, Beijing, Sydney, Atlanta
Barcelona, Vancouver, Salt Lake City, Moscow, Berlin, Rome, Sochi, Seoul
Montreal, Munich, Mexico City, Pyeongchang, Turin/Torino, Calgary, Lake Placid, Amsterdam, Stockholm
Lillehammer, Nagano, Sarajevo, Helsinki, Melbourne, Oslo, Innsbruck, Albertville, Milan/Milan Cortina/Milano Cortina
St Louis/Saint Louis, Antwerp, Chamonix, St Moritz/Saint Moritz, Garmisch-Partenkirchen, Cortina d'Ampezzo/Cortina, Squaw Valley/Palisades Tahoe, Grenoble, Sapporo` },
    { id: 'nba', topic: 'Sport', noun: 'an NBA team (nickname only)', tiers: `
Lakers, Warriors, Bulls, Celtics
Heat, Knicks, Nets, Cavaliers/Cavs, Spurs
Mavericks/Mavs, Rockets, Clippers, Suns, Raptors, 76ers/Sixers
Bucks, Nuggets, Thunder, Magic, Hawks, Jazz
Pistons, Trail Blazers/Blazers, Grizzlies, Timberwolves/Wolves, Pacers
Hornets, Kings, Pelicans, Wizards` },
    { id: 'nfl', topic: 'Sport', noun: 'an NFL team (nickname only)', tiers: `
Patriots, Cowboys, Chiefs, Eagles
Packers, Giants, Steelers, 49ers/Niners, Seahawks
Bears, Raiders, Dolphins, Broncos, Bills, Jets, Rams
Ravens, Vikings, Saints, Falcons, Buccaneers/Bucs, Lions
Panthers, Colts, Chargers, Bengals, Browns, Cardinals
Titans, Texans, Jaguars/Jags, Commanders` },
    { id: 'sports', topic: 'Sport', noun: 'a sport played with a ball, puck or shuttlecock', tiers: `
Football/Soccer/American Football, Basketball, Baseball, Tennis
Volleyball, Golf, Rugby, Hockey/Ice Hockey/Field Hockey
Cricket, Softball, Table Tennis/Ping Pong, Badminton, Lacrosse, Bowling
Handball, Squash, Water Polo, Pickleball, Polo, Dodgeball, Netball, Kickball, Snooker, Pool/Billiards
Racquetball, Hurling, Croquet, Bocce/Boccia, Futsal, Beach Volleyball, Lawn Bowls, Wiffle Ball, Padel
Sepak Takraw, Jai Alai/Pelota/Basque Pelota, Camogie, Shinty, Bandy, Rounders, Petanque, Goalball, Floorball, Korfball, Fives, Real Tennis` },
    { id: 'elements', topic: 'Science', noun: 'a chemical element', tiers: `
Oxygen, Hydrogen, Carbon, Gold, Iron
Helium, Nitrogen, Silver, Copper, Calcium, Sodium, Aluminum/Aluminium, Uranium
Lead, Zinc, Potassium, Chlorine, Nickel, Neon, Lithium, Magnesium, Titanium, Mercury, Tin, Platinum, Sulfur/Sulphur, Silicon
Iodine, Phosphorus, Fluorine, Argon, Plutonium, Cobalt, Boron, Radon, Tungsten, Krypton, Xenon, Arsenic, Chromium, Radium, Manganese, Beryllium
Bromine, Barium, Bismuth, Palladium, Selenium, Cadmium, Vanadium, Gallium, Germanium, Strontium, Polonium, Cesium/Caesium, Antimony, Iridium, Einsteinium, Francium, Thorium, Rhodium, Osmium, Americium, Neodymium, Zirconium, Rubidium, Scandium, Oganesson
Yttrium, Niobium, Molybdenum, Technetium, Ruthenium, Indium, Tellurium, Lanthanum, Cerium, Praseodymium, Promethium, Samarium, Europium, Gadolinium, Terbium, Dysprosium, Holmium, Erbium, Thulium, Ytterbium, Lutetium, Hafnium, Tantalum, Rhenium, Thallium, Astatine, Actinium, Protactinium, Neptunium, Curium, Berkelium, Californium, Fermium, Mendelevium, Nobelium, Lawrencium, Rutherfordium, Dubnium, Seaborgium, Bohrium, Hassium, Meitnerium, Darmstadtium, Roentgenium, Copernicium, Nihonium, Flerovium, Moscovium, Livermorium, Tennessine` },
    { id: 'bones', topic: 'Science', noun: 'a bone in the human body', tiers: `
Femur, Skull/Cranium, Rib/Ribs
Humerus, Tibia, Fibula, Radius, Ulna
Patella/Kneecap, Pelvis, Clavicle/Collarbone, Scapula/Shoulder Blade, Sternum/Breastbone
Mandible/Jawbone, Vertebra/Vertebrae, Coccyx/Tailbone, Phalanges/Phalanx, Stapes/Stirrup, Sacrum, Metatarsal/Metatarsals, Metacarpal/Metacarpals, Hip Bone
Maxilla, Calcaneus/Heel Bone, Talus, Malleus/Hammer, Incus/Anvil, Scaphoid, Zygomatic/Zygomatic Bone/Cheekbone, Atlas, Ilium, Hyoid, Nasal Bone, Frontal Bone, Temporal Bone, Occipital Bone, Parietal Bone
Lunate, Hamate, Capitate, Trapezium, Trapezoid, Triquetrum/Triquetral, Pisiform, Navicular, Cuboid, Cuneiform, Vomer, Ethmoid, Sphenoid, Lacrimal, Palatine, Ischium, Pubis, Axis, Inferior Nasal Concha` },
    { id: 'constellations', topic: 'Science', noun: 'one of the 88 official constellations', tiers: `
Orion, Ursa Major/Great Bear, Ursa Minor/Little Bear
Leo, Scorpius/Scorpio, Gemini, Taurus, Pisces, Aquarius
Libra, Virgo, Aries, Cancer, Capricornus/Capricorn, Sagittarius, Cassiopeia, Andromeda
Pegasus, Draco, Hercules, Perseus, Cygnus, Aquila, Lyra, Crux/Southern Cross, Hydra, Phoenix, Centaurus
Canis Major, Canis Minor, Cepheus, Corvus, Delphinus, Ophiuchus, Cetus, Lupus, Bootes, Auriga, Serpens, Eridanus, Corona Borealis, Lynx, Monoceros
Antlia, Apus, Ara, Caelum, Camelopardalis, Canes Venatici, Carina, Chamaeleon, Circinus, Columba, Coma Berenices, Corona Australis, Crater, Dorado, Equuleus, Fornax, Grus, Horologium, Hydrus, Indus, Lacerta, Leo Minor, Lepus, Mensa, Microscopium, Musca, Norma, Octans, Pavo, Pictor, Piscis Austrinus, Puppis, Pyxis, Reticulum, Sagitta, Sculptor, Scutum, Sextans, Telescopium, Triangulum, Triangulum Australe, Tucana, Vela, Volans, Vulpecula` },
    { id: 'moons', topic: 'Science', noun: 'a named moon in our solar system', tiers: `
Moon/Luna/The Moon
Europa, Titan, Io
Ganymede, Callisto, Phobos, Deimos
Enceladus, Triton, Charon, Mimas
Titania, Oberon, Miranda, Ariel, Rhea, Dione, Tethys, Iapetus, Hyperion, Phoebe, Umbriel
Nereid, Proteus, Pandora, Prometheus, Pan, Daphnis, Atlas, Janus, Epimetheus, Amalthea, Thebe, Metis, Adrastea, Himalia, Puck, Nix, Hydra, Kerberos, Styx, Larissa, Galatea, Despina, Naiad, Thalassa, Hippocamp, Caliban, Sycorax, Cordelia, Ophelia, Juliet, Portia, Rosalind, Belinda, Telesto, Calypso, Helene` },
    { id: 'units', topic: 'Science', noun: 'an SI unit that has its own name', tiers: `
Meter/Metre, Second
Kilogram, Volt, Watt
Newton, Joule, Hertz, Ampere/Amp
Kelvin, Pascal, Ohm, Mole, Degree Celsius/Celsius
Coulomb, Tesla, Farad, Candela, Lumen, Becquerel
Lux, Weber, Henry, Siemens, Sievert, Gray, Katal, Radian, Steradian` },
    { id: 'dinos', topic: 'Nature', noun: 'a dinosaur', tiers: `
Tyrannosaurus/Tyrannosaurus Rex/T Rex, Triceratops, Velociraptor
Stegosaurus, Brachiosaurus, Spinosaurus, Brontosaurus
Ankylosaurus, Allosaurus, Diplodocus, Iguanodon, Pachycephalosaurus
Parasaurolophus, Gallimimus, Dilophosaurus, Carnotaurus, Apatosaurus, Giganotosaurus, Utahraptor, Compsognathus, Protoceratops
Deinonychus, Baryonyx, Megalosaurus, Oviraptor, Styracosaurus, Therizinosaurus, Argentinosaurus, Ceratosaurus, Maiasaura, Troodon, Microraptor, Coelophysis
Plateosaurus, Edmontosaurus, Corythosaurus, Hypsilophodon, Herrerasaurus, Eoraptor, Suchomimus, Carcharodontosaurus, Psittacosaurus, Kentrosaurus, Camarasaurus, Mamenchisaurus, Ouranosaurus, Pachyrhinosaurus, Deinocheirus, Lambeosaurus, Amargasaurus, Majungasaurus, Euoplocephalus, Scelidosaurus, Yutyrannus, Tarbosaurus, Albertosaurus, Gorgosaurus, Sauropelta, Struthiomimus, Ornithomimus, Dromaeosaurus, Torosaurus, Chasmosaurus, Cryolophosaurus, Heterodontosaurus, Dreadnoughtus` },
    { id: 'dogs', topic: 'Nature', noun: 'a dog breed', tiers: `
Labrador Retriever/Labrador/Lab, Golden Retriever, Poodle, German Shepherd/Alsatian, Bulldog/English Bulldog
Chihuahua, Beagle, Pug, Husky/Siberian Husky, Dalmatian, Rottweiler, Dachshund
Boxer, Great Dane, Border Collie, Corgi/Pembroke Welsh Corgi/Cardigan Welsh Corgi, French Bulldog, Shih Tzu, Yorkshire Terrier/Yorkie, Cocker Spaniel, Greyhound, Pomeranian, Doberman/Dobermann/Doberman Pinscher
Maltese, Australian Shepherd, Jack Russell Terrier/Jack Russell, Saint Bernard/St Bernard, Mastiff/English Mastiff, Collie/Rough Collie, Basset Hound, Bloodhound, Akita, Shiba Inu, Chow Chow/Chow, Boston Terrier, Whippet, Samoyed, Schnauzer/Miniature Schnauzer/Giant Schnauzer, Bichon Frise, Pit Bull/American Pit Bull Terrier/Pitbull
Newfoundland, Weimaraner, Vizsla, Shetland Sheepdog/Sheltie, Papillon, Pointer, Irish Setter, English Setter, Irish Wolfhound, Afghan Hound, Alaskan Malamute/Malamute, Bernese Mountain Dog, Pekingese, Airedale Terrier/Airedale, Scottish Terrier/Scottie, West Highland White Terrier/Westie, Cane Corso, Rhodesian Ridgeback, Havanese, Shar Pei, Springer Spaniel/English Springer Spaniel, Staffordshire Bull Terrier, Bull Terrier, Cavalier King Charles Spaniel, Old English Sheepdog, Bullmastiff, Lhasa Apso, Foxhound, Australian Cattle Dog/Blue Heeler
Basenji, Komondor, Puli, Borzoi, Saluki, Xoloitzcuintli/Xolo, Lagotto Romagnolo, Azawakh, Affenpinscher, Leonberger, Keeshond, Schipperke, Kuvasz, Briard, Bouvier des Flandres, Brussels Griffon, Norwegian Elkhound, Otterhound, Harrier, Plott Hound, Bluetick Coonhound, Redbone Coonhound, Kooikerhondje, Pumi, Mudi, Lowchen, Sloughi, Pharaoh Hound, Ibizan Hound, Tibetan Mastiff, Belgian Malinois/Malinois, Dogo Argentino, Bedlington Terrier, Dandie Dinmont Terrier, Cairn Terrier, Norfolk Terrier, Norwich Terrier, Kerry Blue Terrier, Brittany, Great Pyrenees, Anatolian Shepherd, Canaan Dog, Catahoula Leopard Dog` },
    { id: 'fruit', topic: 'Food', noun: 'a fruit', tiers: `
Apple, Banana, Orange, Strawberry, Grape
Pineapple, Mango, Watermelon, Lemon, Pear, Peach, Blueberry, Cherry
Kiwi, Raspberry, Lime, Plum, Grapefruit, Coconut, Blackberry, Tomato, Avocado, Pomegranate, Melon
Papaya, Fig, Apricot, Cantaloupe, Cranberry, Tangerine, Dragon Fruit/Pitaya, Passion Fruit, Date, Nectarine, Guava, Lychee, Clementine, Olive, Honeydew
Star Fruit/Carambola, Persimmon, Kumquat, Gooseberry, Jackfruit, Durian, Elderberry, Plantain, Mulberry, Pomelo, Rhubarb, Blackcurrant, Redcurrant, Quince, Boysenberry, Mandarin/Mandarin Orange, Satsuma, Acai
Rambutan, Mangosteen, Longan, Soursop, Cherimoya, Tamarind, Loquat, Medlar, Salak/Snake Fruit, Yuzu, Bergamot, Ugli Fruit, Damson, Sloe, Feijoa, Sapodilla, Breadfruit, Ackee, Cloudberry, Loganberry, Physalis/Cape Gooseberry, Tamarillo, Citron, Jabuticaba, Kiwano, Lingonberry, Huckleberry, Pawpaw, Salmonberry, Calamansi, Tangelo, Tayberry, Greengage, Prickly Pear` },
    { id: 'veg', topic: 'Food', noun: 'a vegetable', tiers: `
Carrot, Broccoli, Potato, Lettuce
Onion, Cucumber, Spinach, Celery, Cauliflower, Corn/Sweetcorn, Cabbage, Peas/Pea
Kale, Asparagus, Pepper/Bell Pepper, Zucchini/Courgette, Eggplant/Aubergine, Sweet Potato, Beetroot/Beet, Garlic, Radish, Pumpkin, Brussels Sprouts/Brussels Sprout, Green Beans/Green Bean, Tomato
Leek, Turnip, Parsnip, Artichoke, Squash/Butternut Squash, Okra, Arugula/Rocket, Bok Choy/Pak Choi, Shallot, Yam, Scallion/Spring Onion/Green Onion, Mushroom
Rutabaga/Swede, Fennel, Collard Greens/Collards, Watercress, Swiss Chard/Chard, Endive, Radicchio, Kohlrabi, Rhubarb, Cassava/Yuca, Daikon, Chicory, Horseradish, Edamame, Ginger
Celeriac, Romanesco, Salsify, Jicama, Taro, Sunchoke/Jerusalem Artichoke, Samphire, Cardoon, Chayote, Lotus Root, Broccolini/Tenderstem, Rapini/Broccoli Rabe, Mizuna, Sorrel, Oca, Burdock/Gobo, Tatsoi, Nopal/Nopales, Mustard Greens, Purslane, Bitter Melon/Bitter Gourd, Fiddlehead` },
    { id: 'pasta', topic: 'Food', noun: 'a pasta shape', tiers: `
Spaghetti, Macaroni
Penne, Lasagna/Lasagne, Ravioli, Fettuccine
Linguine, Rigatoni, Farfalle/Bow Tie, Fusilli, Tortellini
Ziti, Tagliatelle, Orzo, Gnocchi, Angel Hair, Rotini, Cannelloni, Vermicelli, Conchiglie/Shells
Pappardelle, Bucatini, Orecchiette, Manicotti, Cavatappi, Ditalini, Gemelli, Campanelle, Capellini, Tortelloni, Rotelle, Cavatelli, Agnolotti
Casarecce, Paccheri, Radiatori, Strozzapreti, Trofie, Mafaldine/Mafalda, Garganelli, Bigoli, Pici, Lumache, Stelline, Mezzelune, Anelletti/Anelli, Acini di Pepe, Calamarata, Croxetti, Malloreddus, Cappelletti, Maltagliati, Fregola, Tonnarelli, Cascatelli, Busiate` },
    { id: 'cheese', topic: 'Food', noun: 'a cheese', tiers: `
Cheddar, Mozzarella, Parmesan/Parmigiano Reggiano
Swiss, Brie, American, Feta, Gouda, Blue Cheese/Blue
Provolone, Cream Cheese, Goat Cheese/Goats Cheese, Cottage Cheese, Ricotta, Pepper Jack, Camembert, Monterey Jack/Jack
Gorgonzola, Halloumi, Edam, Colby, Stilton, Gruyere, Red Leicester, Muenster/Munster, Havarti, Asiago
Manchego, Mascarpone, Roquefort, Pecorino/Pecorino Romano/Romano, Paneer, Emmental/Emmentaler, Wensleydale, Burrata, String Cheese, Queso Fresco, Double Gloucester, Limburger, Fontina, Boursin, Babybel, Jarlsberg, Cotija
Taleggio, Comte, Raclette, Reblochon, Epoisses, Cornish Yarg, Caerphilly, Cheshire, Lancashire, Grana Padano, Vacherin, Morbier, Idiazabal, Cambozola, Stracchino, Oaxaca, Port Salut, Pont l'Eveque, Humboldt Fog, Brunost, Scamorza, Caciocavallo, Kashkaval, Quark, Tilsit, Appenzeller, Cabrales, Mimolette, Livarot, Tete de Moine, Casu Marzu` },
    { id: 'instruments', topic: 'Culture', noun: 'a musical instrument', tiers: `
Guitar/Electric Guitar/Acoustic Guitar, Piano, Drums/Drum, Violin
Flute, Trumpet, Saxophone/Sax, Clarinet, Bass/Bass Guitar, Cello, Harp
Trombone, Ukulele, Tuba, Viola, Harmonica, Recorder, Keyboard, Banjo, Xylophone, Triangle
Oboe, Accordion, French Horn, Organ, Double Bass, Bassoon, Tambourine, Mandolin, Piccolo, Bagpipes, Cymbals, Maracas, Synthesizer/Synth, Bongos, Cowbell, Kazoo
Sitar, Harpsichord, Marimba, Lute, Glockenspiel, Timpani/Kettledrum, Didgeridoo, Lyre, Vibraphone, Castanets, Theremin, Euphonium, Cornet, Cor Anglais/English Horn, Djembe, Pan Flute/Pan Pipes, Melodica, Conga, Fiddle, Ocarina, Zither, Bugle, Sousaphone, Gong
Hurdy-Gurdy, Erhu, Koto, Shamisen, Oud, Balalaika, Kalimba/Mbira, Tabla, Celesta, Dulcimer, Glass Harmonica/Glass Armonica, Bouzouki, Guqin, Pipa, Guzheng, Bodhran, Cajon, Shakuhachi, Sarangi, Kora, Duduk, Flugelhorn, Concertina, Bandoneon, Shawm, Sackbut, Crumhorn, Viola da Gamba, Gamelan, Psaltery, Clavichord, Ondes Martenot, Vuvuzela, Nyckelharpa, Tin Whistle, Contrabassoon, Santoor, Veena` },
    { id: 'dances', topic: 'Culture', noun: 'a style of dance', tiers: `
Ballet, Hip Hop, Salsa, Tango, Tap/Tap Dance
Jazz, Waltz, Ballroom/Ballroom Dancing, Breakdancing/Breakdance/Breaking
Swing, Flamenco, Samba, Foxtrot, Contemporary, Line Dance/Line Dancing, Belly Dance/Belly Dancing, Hula
Cha Cha/Cha Cha Cha, Rumba, Jive, Polka, Quickstep, Square Dance, Irish Dance/Irish Dancing, Disco, Bachata, Merengue, Mambo, Lindy Hop, Charleston, Modern
Paso Doble, Bollywood, Bhangra, Capoeira, Krumping/Krump, Reggaeton, Limbo, Can-Can, Twerking, Lyrical, Popping, Locking, Voguing/Vogue, Zumba, Two-Step, Clogging, Morris Dance/Morris Dancing, Highland Dance/Highland Fling, Jitterbug
Bharatanatyam, Kathak, Kathakali, Odissi, Kuchipudi, Mazurka, Minuet, Gavotte, Quadrille, Tarantella, Bolero, Butoh, Kizomba, Zouk, Lambada, Cumbia, Haka, Sirtaki, Hora, Dabke, Garba, Fandango, Sevillanas, Polonaise, Galliard, Pavane, Courante, Sarabande, Bourree, Cakewalk, Black Bottom, Balboa, Forro, Danzon, Tinikling, Csardas, Allemande` },
    { id: 'shakespeare', topic: 'Culture', noun: 'a Shakespeare play', words: false, tiers: `
Romeo and Juliet, Hamlet, Macbeth
A Midsummer Night's Dream/Midsummer Nights Dream, Othello, King Lear/Lear, Julius Caesar
The Tempest/Tempest, Much Ado About Nothing, Twelfth Night, The Merchant of Venice/Merchant of Venice, The Taming of the Shrew/Taming of the Shrew
As You Like It, Antony and Cleopatra, Richard III/Richard the Third, Henry V/Henry the Fifth, The Comedy of Errors/Comedy of Errors
The Winter's Tale/Winters Tale, Measure for Measure, Coriolanus, Richard II/Richard the Second, Titus Andronicus, The Merry Wives of Windsor/Merry Wives of Windsor, Henry IV/Henry IV Part 1/Henry IV Part 2, All's Well That Ends Well, Love's Labour's Lost
Cymbeline, Pericles/Pericles Prince of Tyre, Timon of Athens, Troilus and Cressida, King John, Henry VIII/Henry the Eighth, Henry VI/Henry VI Part 1/Henry VI Part 2/Henry VI Part 3, The Two Gentlemen of Verona/Two Gentlemen of Verona, The Two Noble Kinsmen/Two Noble Kinsmen` },
    { id: 'greek', topic: 'Culture', noun: 'a god, goddess or Titan from Greek myth', tiers: `
Zeus, Poseidon, Hades, Athena
Aphrodite, Apollo, Ares, Hermes, Hera, Artemis
Dionysus, Hephaestus, Demeter, Persephone, Kronos/Cronus/Cronos
Eros, Gaia, Atlas, Nike, Prometheus, Uranus/Ouranos, Hestia, Pan, Helios
Hecate, Iris, Nemesis, Hypnos, Morpheus, Rhea, Eris, Selene, Eos, Tyche, Thanatos, Oceanus, Nyx, Chaos, Asclepius, Hebe
Hyperion, Themis, Mnemosyne, Coeus, Phoebe, Tethys, Theia, Crius, Iapetus, Epimetheus, Leto, Metis, Tartarus, Erebus, Aether, Hemera, Phobos, Deimos, Harmonia, Hygieia, Proteus, Nereus, Triton, Amphitrite, Boreas, Zephyrus, Notus, Eurus, Aeolus, Charon, Styx, Momus, Priapus, Eileithyia, Enyo, Plutus, Pontus` },
    { id: 'pixar', topic: 'Film', noun: 'a Pixar feature film', words: false, tiers: `
Toy Story, Finding Nemo, Cars
Up, The Incredibles/Incredibles, Monsters Inc, Inside Out, Ratatouille
WALL-E, Coco, Toy Story 3, Finding Dory, Toy Story 2
Brave, Soul, Incredibles 2/The Incredibles 2, A Bug's Life/Bugs Life, Inside Out 2, Monsters University, Turning Red, Cars 2
Luca, Toy Story 4, Elemental, Cars 3, Onward
Lightyear, The Good Dinosaur/Good Dinosaur, Elio, Hoppers, Toy Story 5` },
    { id: 'bond', topic: 'Film', noun: 'a James Bond film from the official series', words: false, tiers: `
Skyfall, Casino Royale, Goldfinger
Dr No/Doctor No, GoldenEye, No Time to Die, From Russia with Love
Spectre, Quantum of Solace, Live and Let Die, Die Another Day, Thunderball, You Only Live Twice
Moonraker, Octopussy, Diamonds Are Forever, The Man with the Golden Gun/Man with the Golden Gun, The Spy Who Loved Me/Spy Who Loved Me
Tomorrow Never Dies, The World Is Not Enough/World Is Not Enough, For Your Eyes Only, A View to a Kill/View to a Kill
On Her Majesty's Secret Service, Licence to Kill/License to Kill, The Living Daylights/Living Daylights` },
    { id: 'presidents', topic: 'History', noun: 'the surname of a US president', tiers: `
Trump/Donald Trump, Obama/Barack Obama, Lincoln/Abraham Lincoln, Washington/George Washington, Biden/Joe Biden
Bush/George Bush/George W Bush, Clinton/Bill Clinton, Kennedy/JFK/John F Kennedy, Roosevelt/FDR/Teddy Roosevelt/Franklin Roosevelt, Jefferson/Thomas Jefferson, Reagan/Ronald Reagan
Nixon/Richard Nixon, Adams/John Adams/John Quincy Adams, Carter/Jimmy Carter, Jackson/Andrew Jackson, Johnson/Lyndon Johnson/Andrew Johnson/LBJ
Eisenhower/Dwight Eisenhower, Truman/Harry Truman, Grant/Ulysses S Grant, Madison/James Madison, Ford/Gerald Ford, Wilson/Woodrow Wilson, Monroe/James Monroe
Hoover/Herbert Hoover, Coolidge/Calvin Coolidge, Taft/William Taft, McKinley/William McKinley, Garfield/James Garfield, Cleveland/Grover Cleveland, Harrison/William Henry Harrison/Benjamin Harrison, Polk/James Polk
Tyler/John Tyler, Van Buren/Martin Van Buren, Taylor/Zachary Taylor, Fillmore/Millard Fillmore, Pierce/Franklin Pierce, Buchanan/James Buchanan, Hayes/Rutherford Hayes/Rutherford B Hayes, Arthur/Chester Arthur/Chester A Arthur, Harding/Warren Harding/Warren G Harding` },
    { id: 'langs', topic: 'Tech', noun: 'a programming language', words: false, tiers: `
Python, Java, JavaScript/JS
C++/cpp, C, C#/csharp, HTML
Ruby, PHP, Swift, SQL, TypeScript/TS, Go/Golang, Rust
Kotlin, R, Scratch, Perl, Lua, CSS, Scala, MATLAB, BASIC/Visual Basic, Assembly
Haskell, Fortran, COBOL, Pascal, Dart, Lisp/Common Lisp, Julia, Objective-C, Bash, Elixir, Groovy, F#/fsharp, Clojure
Erlang, Prolog, Ada, Smalltalk, Scheme, OCaml, Zig, Nim, APL, Forth, Tcl, Racket, Crystal, Brainfuck, Eiffel, Simula, ALGOL, Elm, Gleam, Idris, Agda, D, J, K, Standard ML/SML, PostScript, Odin, Raku, Hack, Solidity, Verilog, VHDL, Logo, ABAP, PureScript` },
    { id: 'currencies', topic: 'Money', noun: 'the name of a currency in use today', tiers: `
Dollar/US Dollar, Euro, Pound/Pound Sterling/Sterling
Yen, Peso, Rupee, Won
Yuan/Renminbi, Franc/Swiss Franc, Ruble/Rouble, Real, Krona/Krone
Rand, Dinar, Baht, Lira, Shekel, Zloty, Dirham, Shilling, Riyal, Rupiah
Dong, Ringgit, Naira, Forint, Koruna, Dram, Birr, Sol, Leu, Hryvnia, Taka, Rial, Cedi, Guarani, Quetzal
Lempira, Kwacha, Kwanza, Kip, Riel, Kyat, Tugrik/Togrog, Tenge, Som, Manat, Lari, Lek, Denar, Pula, Dalasi, Leone, Ariary, Metical, Lilangeni, Loti, Ouguiya, Nakfa, Ngultrum, Rufiyaa, Pataca, Balboa, Cordoba, Boliviano, Bolivar, Gourde, Vatu, Tala, Paanga, Kina, Afghani, Somoni, Dobra` },
    { id: 'gems', topic: 'Nature', noun: 'a gemstone', tiers: `
Diamond, Ruby, Emerald, Sapphire
Amethyst, Pearl, Opal, Topaz, Jade
Garnet, Turquoise, Quartz, Aquamarine, Amber, Onyx, Rose Quartz
Peridot, Lapis Lazuli/Lapis, Moonstone, Citrine, Obsidian, Tourmaline, Agate, Jasper, Malachite, Coral
Tanzanite, Zircon, Spinel, Morganite, Alexandrite, Bloodstone, Labradorite, Carnelian, Jet, Sunstone, Tigers Eye/Tiger Eye, Chalcedony, Fluorite, Hematite, Beryl
Chrysoberyl, Chrysoprase, Iolite, Kunzite, Rhodonite, Rhodochrosite, Sodalite, Larimar, Painite, Benitoite, Taaffeite, Apatite, Sardonyx, Heliodor, Tsavorite, Amazonite, Ammolite, Charoite, Kyanite, Sphene, Red Beryl/Bixbite, Grandidierite, Musgravite, Demantoid, Zoisite, Diopside, Andalusite, Danburite, Sugilite, Azurite, Howlite` },
    { id: 'greekletters', topic: 'Language', noun: 'a letter of the Greek alphabet', words: false, tiers: `
Alpha, Beta
Omega, Delta, Gamma, Pi
Sigma, Theta
Epsilon, Lambda, Phi, Zeta
Mu, Kappa, Iota, Eta, Psi, Rho, Chi, Tau
Upsilon, Omicron, Xi, Nu` }
  ];
  root.KZ_SETS = SETS;
  if (typeof module !== 'undefined') module.exports = SETS;
})(typeof window !== 'undefined' ? window : globalThis);
