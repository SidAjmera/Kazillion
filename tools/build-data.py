"""Builds public/js/data-more.js from open lists.
Usage: python tools/build-data.py <path to a checkout of github.com/dariusk/corpora (CC0)>
Needs `pip install wordfreq`; word frequency decides how rare an unranked answer is."""
import json, re, sys, unicodedata, pathlib
from wordfreq import zipf_frequency
C = pathlib.Path(sys.argv[1]) / 'data'
HERE = pathlib.Path(__file__).parent
load = lambda p: json.loads((C / p).read_text())
norm = lambda s: re.sub(r'[^a-z0-9+#]+', ' ', re.sub(r"['’.]", '', ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower().replace('&', ' and '))).strip()
# Phrases score as their words do, so each extra word costs some frequency.
freq = lambda s: zipf_frequency(norm(s.split('/')[0]), 'en') - 1.2 * norm(s.split('/')[0]).count(' ')
JUNK = set(map(norm, '''Fish|Cooking fish|Birds|Nut|Bone|Butter|Cheese|Cheese product|Bros|Full on|University|Citizen of Antigua and Barbuda|Stuff|C change|Top|Fool|43-Man Squamish|Team play|Field game|Club|God Father|God Mother|Eagle ray|Bell pepper|Chrysantemum|Griffon'''.split('|')))
OBVIOUS = {}
for line in (HERE / 'obvious.txt').read_text().splitlines():
    if line and line[0] != '#':
        k, v = line.split(':', 1); OBVIOUS[k] = {norm(a): i for i, part in enumerate(v.split('|')) for a in part.split(',')}
def clean(items):
    """Tidy names and join repeats. A repeat's aliases are kept: "mayonnaise" then "mayonnaise/mayo" gives both."""
    out, home = [], {}
    for raw in items:
        parts = [re.sub(r'\s*[\(\[].*?[\)\]]', '', p).strip(' *') for p in raw.split('/')]
        parts = [p for p in parts if p and norm(p) and len(p) < 45 and ',' not in p]
        if not parts: continue
        found = [home[norm(p)] for p in parts if norm(p) in home]
        entry = found[0] if found else []
        if not found: out.append(entry)
        for other in found[1:]:
            if other is not entry:
                for p in other: home[norm(p)] = entry
                entry += other; out[:] = [e for e in out if e is not other]
        for p in parts:
            if norm(p) not in home: home[norm(p)] = entry; entry.append(p)
    return ['/'.join([e[0][0].upper() + e[0][1:]] + e[1:]) for e in out]
def tiers(items, pins):
    """Split a list by how often each answer appears in everyday English."""
    out = [[] for _ in range(6)]; rest = []; hit = set()
    for s in items:
        pin = next((pins[k] for k in map(norm, s.split('/')) if k in pins), None)
        if pin is None: rest.append(s)
        else: out[pin].append(s); hit.update(map(norm, s.split('/')))
    missing = set(pins) - hit
    if missing: print('  pinned but not listed:', sorted(missing))
    rest.sort(key=lambda s: -freq(s)); n = len(rest)
    for i, s in enumerate(rest):
        out[2 if i < n * .12 else 3 if i < n * .38 else 4 if i < n * .72 else 5].append(s)
    return out
new = []
def add(id, topic, noun, items, words=True, drop=None):
    t = tiers(clean([i for i in items if norm(i.split('/')[0]) not in JUNK or (id, i) == ('sandwich', 'Club')]), OBVIOUS.get(id, {})); assert all(t), (id, [len(x) for x in t])
    d = dict(id=id, topic=topic, noun=noun, tiers=t)
    if not words: d['words'] = False
    if drop: d['drop'] = drop
    new.append(d)

clothing = load('objects/clothing.json')['clothes'] + 'anorak, balaclava, bandana, beanie, beret, bikini, blazer, blouse, boots, bow tie, bowler hat, boxers/boxer shorts, bra, bracelet, braces/suspenders, cap/baseball cap, cape, cardigan, cargo pants, cloak, clogs, coat, corset, cravat, crop top, cufflinks, cummerbund, dress, dressing gown/bathrobe/robe, dungarees/overalls, earmuffs, earrings, espadrilles, fascinator, fedora, fez, flip flops, gilet, glasses, gloves, hat, headband, heels/high heels, helmet, hoodie, jacket, jeans, jumper/sweater/pullover, jumpsuit, kaftan, kilt, kimono, lederhosen, leggings, leg warmers, loafers, mittens, monocle, moccasins, necklace, nightgown, pajamas/pyjamas, panama hat, petticoat, pinafore, plimsolls, plus fours, polo shirt, poncho, pumps, raincoat, ring, romper, sandals, sari, sarong, sash, scarf, shawl, shirt, shoes, shorts, skirt, slippers, snood, socks, sombrero, spats, stilettos, stockings, suit, sunglasses, swimming trunks/swim trunks, swimsuit, tank top, tiara, tie/necktie, tights, toga, top hat, trainers/sneakers, trench coat, trousers/pants, t-shirt/tee, turban, turtleneck, tutu, tuxedo, underpants/underwear, uniform, veil, vest, waistcoat, watch, wellies/wellington boots, wetsuit'.split(', ')
for block in re.split(r'\n(?=\w+ \| )', re.sub(r'^#.*\n', '', (HERE / 'everyday.txt').read_text())):
    head, _, body = block.partition('\n'); id, topic, noun = [x.strip() for x in head.split('|')]
    items = [x.strip() for x in body.replace('\n', ', ').split(',') if x.strip()]
    if id == 'clothes': items = clothing
    if id == 'animal': items += load('animals/common.json')['animals']
    if id == 'bird': items += load('foods/poultry.json')['bird'] + [b.replace('-', ' ') if False else b for f in load('animals/birds_north_america.json')['birds'] for b in f['members']]
    if id == 'dessert': items += load('foods/breads_and_pastries.json')['pastries']
    if id == 'body': items += load('humans/bodyParts.json')['bodyParts']
    if id == 'vehicle': items = [i for i in items if i != 'zeppelin']
    add(id, topic, noun, items, drop=dict(tree='tree', icecream='ice cream', drink=None).get(id))

caps = [c['capital'] for c in load('geography/countries_with_capitals.json')['countries']]
fix = {'Kiev': 'Kyiv/Kiev', 'Astana': 'Astana/Nur-Sultan', 'Washington, D.C.': 'Washington DC/Washington'}
add('capitals', 'Places', "a country's capital city", [fix.get(c, re.split(r'[,(;]', c)[0].strip()) for c in caps] + ['Washington DC/Washington'])
seas = load('geography/oceans.json')
add('seas', 'Places', 'a sea, ocean, gulf or bay', [o['name'] + ' Ocean/' + o['name'] for o in seas['oceans']] + [s['name'] + ('/' + s['name'][:-4] if s['name'].endswith(' Sea') else '') for s in seas['seas']])
add('rivers', 'Places', 'a river', [r['name'] for r in load('geography/rivers.json')['rivers']] + 'Thames, Seine, Severn, Trent, Tyne, Mersey, Clyde, Shannon, Liffey, Tiber, Arno, Loire, Rhone, Garonne, Ebro, Tagus, Douro, Elbe, Oder, Vistula, Danube, Rhine, Volga, Don, Dnieper, Dniester, Jordan, Tigris, Euphrates, Ganges, Indus, Brahmaputra, Mekong, Yangtze, Yellow River/Huang He, Congo, Zambezi, Limpopo, Orange, Niger, Amazon, Orinoco, Hudson, Potomac, Delaware, Colorado, Rio Grande, Missouri, Mississippi, Ohio, Yukon, Murray, Darling, Avon, Po, Main, Moselle, Tweed, Cam'.split(', '), drop='river')
add('tube', 'Places', 'a London Underground station', [s['name'] for s in load('geography/london_underground_stations.json')['stations']] + ['Nine Elms', 'Battersea Power Station'], drop='station')
add('uscity', 'Places', 'a US city', [c['city'] for c in load('geography/us_cities.json')['cities']] + ['Nashville', 'Louisville', 'Honolulu', 'Indianapolis', 'Lexington', 'Augusta'])
e = load('geography/english_towns_cities.json')
add('engtown', 'Places', 'a town or city in England', e['cities'] + e['towns'] + ['London', 'Brighton', 'Newcastle', 'Hull'])
add('nationality', 'Places', 'a nationality', load('geography/nationalities.json')['nationalities'] + ['Korean', 'Scottish', 'Welsh', 'Taiwanese', 'Palestinian'])
add('mlb', 'Sport', 'a Major League Baseball team (nickname only)', 'Diamondbacks/D-backs, Braves, Orioles, Red Sox, Cubs, White Sox, Reds, Guardians, Rockies, Tigers, Astros, Royals, Angels, Dodgers, Marlins, Brewers, Twins, Mets, Yankees, Athletics/As, Phillies, Pirates, Padres, Giants, Mariners, Cardinals, Rays, Rangers, Blue Jays, Nationals'.split(', '), words=False)
add('nhl', 'Sport', 'an NHL team (nickname only)', 'Ducks, Bruins, Sabres, Flames, Hurricanes, Blackhawks, Avalanche, Blue Jackets, Stars, Red Wings, Oilers, Panthers, Kings, Wild, Canadiens/Habs, Predators, Devils, Islanders, Rangers, Senators, Flyers, Penguins, Sharks, Kraken, Blues, Lightning, Maple Leafs/Leafs, Canucks, Golden Knights, Capitals, Jets, Mammoth'.split(', '), words=False)
add('sport', 'Sport', 'a sport', load('sports/sports.json')['sports'] + ['Football/Soccer', 'Ice Hockey/Hockey', 'Gymnastics', 'Track and Field/Athletics', 'Table Tennis/Ping Pong', 'Formula 1/F1', 'Swimming', 'Diving', 'Pickleball', 'Padel', 'MMA/Mixed Martial Arts', 'Rugby/Rugby Union/Rugby League', 'Hurling', 'Darts', 'Snooker'])
add('job', 'Everyday', 'a job', load('humans/occupations.json')['occupations'] + 'manager, mechanic, scientist, politician, soldier, youtuber, teacher, doctor, nurse, firefighter/fireman, police officer/policeman/cop, plumber, chef/cook, pilot, lawyer, dentist, builder, farmer, vet/veterinarian, astronaut, barista, YouTuber, software engineer, postman/mailman, hairdresser, cashier'.split(', '))
add('flower', 'Nature', 'a flower', load('plants/flowers.json')['flowers'] + 'rose, tulip, daisy, daffodil, sunflower, lily, orchid, poppy, violet, iris, carnation, chrysanthemum, dahlia, peony, hydrangea, lavender, marigold, pansy, petunia, geranium, begonia, snowdrop, bluebell, crocus, hyacinth, primrose, foxglove, hibiscus, jasmine, lotus, magnolia, azalea, rhododendron, camellia, gardenia, freesia, gladiolus, delphinium, snapdragon, sweet pea, buttercup, cornflower, forget-me-not, lupin/lupine, hollyhock, honeysuckle, wisteria, clematis, fuchsia, aster, zinnia, cosmos, anemone, ranunculus, alstroemeria, gerbera, protea, bird of paradise, edelweiss, nasturtium, cyclamen, hellebore, verbena, yarrow, allium, agapanthus, thistle, dandelion, cowslip, columbine/aquilegia, busy lizzie/impatiens, bougainvillea, oleander, plumeria/frangipani, lily of the valley, water lily, amaryllis, statice, stock, phlox, salvia, scabious, echinacea/coneflower, black-eyed susan, morning glory, passion flower, periwinkle, candytuft, lobelia, viola, heather, gorse, trillium'.split(', '))
add('spice', 'Food', 'a herb or spice', (lambda h: h['herbs'] + h['spices'])(load('foods/herbs_n_spices.json')) + 'salt, pepper/black pepper, cinnamon, basil, oregano, thyme, rosemary, parsley, sage, mint, coriander/cilantro, cumin, turmeric, paprika, ginger, nutmeg, cloves/clove, chilli/chili/chili powder, garlic/garlic powder, vanilla, saffron, bay leaf, dill, chives, tarragon, cardamom, star anise, fennel, mustard, cayenne pepper/cayenne'.split(', '))
add('condiment', 'Food', 'a sauce or condiment', load('foods/condiments.json')['condiments'] + 'ketchup/tomato sauce, mustard, mayonnaise/mayo, bbq sauce/barbecue sauce, hot sauce, soy sauce, ranch, relish, salsa, tartar sauce, gravy, hollandaise, bechamel, pesto, sriracha, horseradish, vinegar, honey mustard, sweet chilli sauce, hoisin sauce, teriyaki, oyster sauce, fish sauce, worcestershire sauce, mint sauce, cranberry sauce, guacamole, hummus, tzatziki, chimichurri, aioli, marinara, alfredo, thousand island, tahini, tabasco, brown sauce, apple sauce, marmite'.split(', '), drop='sauce')
add('cocktail', 'Food', 'a cocktail', load('foods/iba_cocktails.json')['cocktails'] + 'Margarita, Mojito, Martini, Cosmopolitan, Old Fashioned, Manhattan, Negroni, Pina Colada, Daiquiri, Mai Tai, Bloody Mary, Whiskey Sour, Moscow Mule, Long Island Iced Tea, Espresso Martini, Aperol Spritz, Sex on the Beach, Tequila Sunrise, White Russian, Bellini, Mimosa, Sidecar, Mint Julep, Tom Collins, Gimlet, Sazerac, Dark and Stormy, Caipirinha, Paloma, Singapore Sling, Zombie, Pisco Sour, French 75, Boulevardier, Penicillin, Bramble, Corpse Reviver, Aviation, Hurricane, Blue Lagoon, Harvey Wallbanger, Screwdriver, Gin Fizz, Kir Royale, Last Word, Pornstar Martini, Bees Knees, Clover Club, Amaretto Sour, Gin and Tonic, Rusty Nail'.split(', '))
add('sandwich', 'Food', 'a type of sandwich', [s['name'] for s in load('foods/sandwiches.json')['sandwiches']] + ['Peanut butter', 'Bacon', 'Submarine/Sub', 'Meatball', 'Ham and cheese', 'Grilled cheese/Cheese toastie/Toastie', 'Tuna', 'Egg salad', 'BLT', 'Club', 'Reuben', 'Hamburger/Burger', 'Peanut butter and jelly/PBJ', 'Turkey', 'Chicken', 'Ham', 'Cheese'], drop='sandwich')
add('seafood', 'Food', 'a fish or shellfish people eat', load('foods/fish.json')['fish'] + load('foods/shellfish.json')['fish'] + 'salmon, tuna, cod, haddock, trout, mackerel, sardine, anchovy, halibut, sea bass, shrimp/prawn, crab, lobster, oyster, mussel, clam, scallop, squid/calamari, octopus, eel, herring, tilapia, catfish, plaice, sole, monkfish, pollock, snapper/red snapper, swordfish, crayfish/crawfish, langoustine, cockle, winkle, whelk, sea urchin, turbot, skate, perch, pike, carp, mahi mahi, grouper'.split(', '))
add('fabric', 'Everyday', 'a fabric', load('materials/fabrics.json')['fabrics'] + 'cotton, wool, silk, denim, linen, polyester, leather, velvet, nylon, satin, lace, fleece, felt, corduroy, tweed, suede, cashmere, chiffon, spandex/lycra/elastane, flannel, rayon, canvas'.split(', '))
add('cat', 'Nature', 'a cat breed', load('animals/cats.json')['cats'], drop='cat')
add('creature', 'Culture', 'a mythical creature', load('mythology/monsters.json')['names'] + load('mythology/greek_monsters.json')['greek_monsters'] + 'medusa, unicorn, dragon, mermaid, vampire, werewolf, phoenix, centaur, minotaur, bigfoot/sasquatch, loch ness monster/nessie, yeti/abominable snowman, kraken, griffin/gryphon, troll, goblin, ogre, fairy, elf, gnome, dwarf, giant, leprechaun, banshee, cyclops, pegasus, hydra, chimera, sphinx, basilisk, gorgon, harpy, siren, satyr, faun, nymph, wyvern, cockatrice, manticore, golem, djinn/genie, zombie, ghoul, chupacabra, jackalope, kelpie, selkie, imp, pixie, sprite, cerberus, hippogriff, leviathan, behemoth, kappa, tengu, kitsune, wendigo, thunderbird, roc, jormungandr, fenrir, sleipnir, mothman, jersey devil, bunyip, naga, lamia, succubus, incubus, boggart, brownie, redcap, valkyrie, baba yaga, quetzalcoatl'.split(', '))
add('genre', 'Culture', 'a music genre', load('music/genres.json')['genres'] + 'pop, rock, hip hop/rap, jazz, classical, country, blues, metal/heavy metal, reggae, folk, soul, punk/punk rock, disco, funk, techno, house, electronic/EDM, indie, r&b/rnb/rhythm and blues, opera, gospel, k-pop, grunge, ska, trap, drill, dubstep, drum and bass, ambient, bluegrass, latin, salsa, afrobeats, emo, trance, garage, grime, alternative'.split(', '), drop='music')
sci = list(dict.fromkeys(load('humans/scientists.json')['scientists'] + ['Thomas Edison', 'Ada Lovelace', 'Katherine Johnson', 'Tim Berners-Lee', 'Robert Oppenheimer', 'Brian Cox', 'Bill Nye']))
last = [norm(s).split(' ')[-1] for s in sci]
add('scientist', 'Science', 'a famous scientist', [s + ('/' + s.split(' ')[-1] if last.count(l) == 1 else '') for s, l in zip(sci, last)], words=False)

hand = json.loads(sys.stdin.read())  # existing answers per hand-ranked set
# Misspellings, repeats and things that aren't the category at all.
NOT = dict(fruit='Kiwi fruit|Mandarine|Currant|Chili pepper', instruments='Saxaphone', veg='Lavender|Chamomile|Paprika|Herbs and spice|Legume|Tubers|Anise|Caraway|Topinambur|Soy bean')
sources = dict(fruit=load('foods/fruits.json')['fruits'], veg=load('foods/vegetables.json')['vegetables'], cheese=load('foods/curds.json')['curds'], dinos=load('animals/dinosaurs.json')['dinosaurs'], dogs=load('animals/dogs.json')['dogs'], gems=load('materials/gemstones.json')['gemstones'], instruments=load('music/instruments.json')['instruments'], langs=load('technology/programming_languages.json') if isinstance(load('technology/programming_languages.json'), list) else next(v for v in load('technology/programming_languages.json').values() if isinstance(v, list)))
extend = {}
for id, items in sources.items():
    have = {norm(k) for t in hand[id] for a in t for k in a.split('/')}; t = [[], [], [], [], [], []]
    for s in clean([i if isinstance(i, str) else i['name'] for i in items]):
        ks = [k for k in map(norm, s.split('/'))]
        if ks[0] in JUNK or ks[0] in map(norm, NOT.get(id, '').split('|')): continue
        if any(k in have or k + 's' in have or k.rstrip('s') in have for k in ks): continue
        have.update(ks); f = freq(s); t[4 if f >= 2.6 else 5].append(s)
    extend[id] = t
# Everyday answers from extra.txt. A synonym joins its original; "green apple" lands one tier above "apple";
# "answer@5" sets the tier by hand;
# anything else takes the tier whose answers are about as common in English.
base = {d['id']: d['tiers'] for d in new}
for id, t in hand.items(): base[id] = [a + b for a, b in zip(t, extend.get(id, [[]] * 6))]
compact = lambda s: norm(s).replace(' ', '')
# extra.txt is typed in lower case; names of places and people get their capitals back here.
TITLE = set('africa asia europe americas eurocaps capitals seas rivers uscity engtown shakespeare greek scientist'.split())
PROPER = {w.lower(): w for w in 'XL US UK IT DJ BBQ TV PE ICT NFL New York Francisco Christmas Claus Ness Loch Joaquin Kwai Cola Coke Pepsi Mac Ten SEAL American English French Italian Spanish German Greek African Chinese Japanese Indian Irish Scottish Welsh Mexican Turkish Danish Swiss Belgian Russian Persian Arabian Siberian Bengal America Jose Diego Paulo'.split() if w not in ('IT', 'New', 'Ten', 'Mac', 'Cola')}
PHRASES = {'It support': 'IT support', 'It technician': 'IT technician', 'Big mac': 'Big Mac', 'Coca cola': 'Coca-Cola', 'Edward iii': 'Edward III', 'Zimbabwe gold': 'Zimbabwe Gold'}
def cased(id, name):
    words = name.split(' ')
    if id in TITLE: words = [w if w in ('and', 'of', 'the', 'de', 'la') else w[:1].upper() + w[1:] for w in words]
    else: words = [PROPER.get(w.lower(), w) for w in words]
    out = ' '.join(words).replace('new York', 'New York').replace('san Francisco', 'San Francisco')
    out = out[:1].upper() + out[1:]
    return PHRASES.get(name[:1].upper() + name[1:], out)
for line in (HERE / 'extra.txt').read_text().splitlines():
    if not line or line[0] == '#': continue
    id, body = line.split(':', 1); ts = base[id]; at = {}
    for i, t in enumerate(ts):
        for a in t:
            for k in a.split('/'): at.setdefault(compact(k), (i, a.split('/')[0]))
    mid = [sorted(map(freq, t))[len(t) // 2] for t in ts]
    adds = extend.setdefault(id, [[] for _ in range(6)]); pending = []; group = {}
    raws = list(dict.fromkeys(filter(None, map(str.strip, body.split(',')))))
    listed = set(at) | {compact(x.split('@')[0]) for x in raws if '=' not in x}
    raws += list(dict.fromkeys(x.split('=')[1] for x in raws if '=' in x and compact(x.split('=')[1]) not in listed))
    for raw in raws:
        a, _, same = raw.partition('=')
        if same: pending.append((a, same)); continue
        a, _, fixed = a.partition('@')
        if compact(a) in at: continue
        words = norm(a).split(); part = [at[k][0] for k in (words[-1], words[0]) if len(words) > 1 and k in at]
        tier = min(4, part[0] + 1) if part else max(1, min(4, min(range(6), key=lambda i: abs(mid[i] - freq(a)))))
        if fixed: tier = int(fixed) - 1
        name = a[0].upper() + a[1:]; at.setdefault(compact(a), (tier, name)); group[compact(name)] = (tier, [name])
    for a, same in pending:
        if compact(a) in at: continue
        tier, name = at[compact(same)]; group.setdefault(compact(name), (tier, [name]))[1].append(a)
    for tier, names in group.values(): adds[tier].append('/'.join(cased(id, n) for n in names))
out = HERE.parent / 'public/js/data-more.js'
out.write_text('/* Generated by tools/build-data.py. Lists: github.com/dariusk/corpora (CC0) plus tools/extra.txt. */\n(function (root) {\n  const MORE = ' + json.dumps(dict(sets=new, extend=extend), ensure_ascii=False, separators=(',', ':')).replace('{"id"', '\n{"id"') + ';\n  root.KZ_MORE = MORE;\n  if (typeof module !== "undefined") module.exports = MORE;\n})(typeof window !== "undefined" ? window : globalThis);\n')
for d in new: print(d['id'], [len(x) for x in d['tiers']], '|', ', '.join(d['tiers'][0][:7]), '|', ', '.join(d['tiers'][5][:5]))
for k, v in extend.items(): print('+', k, [len(x) for x in v], v[3][:8])
