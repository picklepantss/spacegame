"""Colours sampled from the concept image. Everything in the game picks from here."""
PAL = dict(
    # architecture
    cream='#d2b199', cream2='#c9a58c', creamdk='#b08e7a', creamwarm='#deb07e', plaster='#d9bda6', stoneblue='#a9a3bf',
    teal='#5b858b', tealdk='#4a6d75', frame='#4a425c', framedk='#38324a', glassblue='#5c6f9a',
    window='#fdd23f', windowoff='#3a3a58',
    red='#b33f4a', reddk='#8c3240', awnred='#b8424d', awnwhite='#d8c6cc', fascia='#a53a46', lav='#8d86a8', lavdk='#6c6688',
    # ground
    road='#7d75b2', road2='#756da9', walk='#8f86b4', curb='#8880ac', plaza='#9087b3', lawn='#64753f', lawn2='#6f7f45', lawndk='#55653a',
    soil='#5a4450', hatch='#5f5b78', deck='#6f6a90',
    # structure
    beam='#4c4b67', beamdk='#3a394f', bulk='#383a52', bulk2='#454862', bulk3='#2d2e42', pipe='#6d6a8c', pipe2='#7c5a62', steel='#8b88a6',
    # props
    lamp='#6f62a4', lampdk='#5a4f8a', lampglow='#fff08c', trash='#5c5684', trashdk='#443f66', bench='#94606a', benchleg='#5b5680',
    bush='#69793f', bushdk='#55653a', leaf='#7d8f43', leafblue='#4f8a80', stalk='#8f6f9f', petal='#c8619a', petal2='#e58a3c', petal3='#b99be0',
    scoot='#8f79b4', scootdk='#6d5a94', rubber='#35303f', metal='#a6a0ba', metaldk='#706a88',
    bus='#e29a1e', busdk='#b87514', buswin='#4a5272', black='#1b1822', ink='#0b0910',
    yellow='#f2b11c', hazard='#e0a326', hazardk='#2d2a36',
    cheese='#fdc132', crust='#d9862f', crustdk='#b0642a', pep='#d24638', ring='#f77862',
    white='#ece4e6', offwhite='#d9d0d6', grey='#8c879c', greydk='#5d586e',
    doorred='#d6564f', doorpink='#b65f97', doorgreen='#7d9a4c', doorblue='#5a7fc0', doororange='#dd8a3a', doorteal='#4f9a94', dooryellow='#dcae3e', doorpurple='#7a62b0',
    cloth='#c569a4', cloth2='#e7dfe6', cloth3='#6f8fd0', cloth4='#e7a03c', cloth5='#7fae6a',
    wood='#a9705a', wooddk='#83544a', floorA='#d9b48c', floorB='#a8464a', wallwarm='#e8ac52', wallwarm2='#d6924a', counter='#a53a46', countertop='#e2cdb8',
    oven='#8b6a6a', ovenhot='#ff9a2e', menu='#3c3550',
    screen='#7fd6b8', screenpink='#f27aa6', bulbwarm='#ffe08a', gold='#e8b53a',
    # player
    mumskin='#63bdb4', dadskin='#439a9c', petallt='#d97fb0', dressmum='#e0a838', aprondk='#cdbfc0', cardig='#7c9169', cardidk='#657a55', shirtdad='#ead9c0', slacksdad='#5a5478', romper='#8f7fce', romperdk='#7464b4',
    skin='#4fb3b0', skindk='#3f9a9b', navy='#2b2f6f', spike='#f4681f', hoodie='#f4a80c', hoodiedk='#dd930a', pack='#c93434', packdk='#a82a30',
    shorts='#41395c', shortsdk='#332d4a', shoeo='#f47a22', shoew='#e6d9de', sole='#efe6e8', tread='#9b8f9c', string='#f1e8dc',
    # npcs
    blob='#a878c4', blobspot='#8758a8', blobbelly='#b98cd2', capred='#c23b3c', capwhite='#ece2e4', shoenavy='#3f4a80', fry='#fbc02d', frybox='#d8352f',
    iris='#a9c63c', irisdk='#8aa531', tee='#ece6ea', teeblue='#6f8fc8', tan='#bb8a5a', shoeblue='#4a78c4',
    pip='#e8709a', pipdk='#cc5480', helmet='#ece2e4', helmetstripe='#4f9fb8', overalls='#4b6aa8',
    dreel='#8ba3b8', dreeldk='#6f8598', shirt='#dcd3d8', tie='#b54a55', slacks='#6a5a52', bag='#b98a5e', leek='#8fb04a',
    vander='#d79a7c', vanderspot='#b87862', dress='#6d5fb0', pearl='#f0e6da', glasses='#c23b6a', gerald='#7db26a', geraldbelly='#c9d88a', geraldfoot='#e08a3a', collar='#c23b3c',
    fenn='#d9c7a0', fenncap='#b8503f', fenndot='#efe2c8', blazer='#3f6a66', bowtie='#e8a02c', satchel='#8a5a3c',
    nino='#d4583f', ninobelly='#ea8a62', chef='#f0e8e8', apron='#ece2dc', dough='#f0dcb4', doughdk='#d8bd8c', moustache='#3a2830',
    oort='#9ab07a', oortdk='#7f9462', curler='#e07aa8', robe='#c87fb0', rumi='#6a8fd6',
    mouthdk='#5a1a26', tongue='#e0606a', tooth='#fbf4ec',
    # atomic-age garden and gadgets
    bushlt='#8a9c4c', bushlo='#4f6138', fern='#4a8a7c', fernlt='#74b39a', ferndk='#376a66', plum='#7d5f9c', plumlt='#a484bf', moss='#5e7a45', mosslt='#8fa552',
    coral='#df6b58', corallt='#ee9175', coraldk='#b34e48', mint='#8fc4a8', mintdk='#639a88', aqua='#5fa9ae', aqualt='#8fcac6', aquadk='#427f8a', mustard='#dba63c', mustarddk='#b5822c', salmon='#e8a08a', bone='#e9dcc8', bonedk='#c4b29c',
    chrome='#b9b6cc', chromedk='#7f7b98', chromelt='#dedbe8', neonpink='#ff7fb0', neonteal='#7ff0dc', neonamber='#ffc64d', bulbon='#fff0b0', screenblue='#8fb8f0', foam='#f4eef6', tubcol='#efe3dc', grape='#8a5fc0', lime='#a8cc4a', limedk='#86a838', peach='#f2b28a', sky='#6aa2dc', skydk='#4b7cb8', rustold='#b8603c',
    farhull='#4b4964', farhull2='#5b5674', farlit='#ffc83c',
    # homes: one civilisation, eight ways of living in it
    hull='#a199a8', hulllt='#b7aebb', hulldk='#837b8f', hullin='#cfc3c4', rib='#514e63', riblt='#666279', ribdk='#3b394b', gasket='#4f827d', gasketdk='#396460', clamp='#e0702a', clampdk='#b4541c',
    hullw='#aca194', hullwlt='#c2b7a8', hullwdk='#8d8178', hullb='#949cab', hullblt='#abb3c0', hullbdk='#777e92', hullg='#99a297', hullglt='#b0b9ab', hullgdk='#7c867d', hullr='#ae9a9c', hullrlt='#c4b0b0', hullrdk='#8f7b82', tank='#3f8f96', tankdk='#2c6874', tanklt='#7cc4bd', sand='#e3c994',
    wallin='#e2b264', wallin2='#cf9750', wallmint='#a3bda6', wallrose='#dda58c', wallcream='#ecd5a4', ceilin='#efcf92', floorin='#b98257', floorin2='#a8744d', trimin='#8f5f45', shutter='#8d8698', stonecap='#8c8596', tile='#a9cbc4', tile2='#7fa9a6', sheet='#5b69b0', sheetlt='#7d8bd0', cushion='#c9573f', cushiondk='#a34432', sage='#93a56f', rugblue='#4c5a8e', paper='#f3ead8',
    # number six, room by room. A hair's breadth apart on purpose: a look can repaint one room without touching the next (src/render/look.ts)
    livwall='#e2b265', livceil='#efcf93', livfloor='#b98258', hallwall='#e2b266', hallceil='#efcf94', hallfloor='#b98259', kitwall='#ecd5a5', kitceil='#efcf95', kitfloor='#a8744e',
    bedwall='#a3bda7', bedceil='#efcf96', bedfloor='#a8744f', parwall='#dda58d', parceil='#efcf97', parfloor='#a87450', shopwall='#e8ac53', shopdado='#d6924b',
    # Aurora Gardens
    shell='#c6b6cc', shell2='#d8b9a6', shell3='#b9b3d2', shelldk='#9a8bab', shellin='#e6c79c', lily='#5d9a62', lilylt='#8cba70', lilydk='#457a52', pond='#3b4f7a', water='#2c5a7c',
    glassdoor='#8fb4bb', mwall='#918a95', mwalllt='#a8a0aa', mwalldk='#736c79', mrib='#4d4857', mriblt='#676173', mribdk='#38343f', mfloor='#847d8d', mfloor2='#978f9c', mfloordk='#716a7a', mteal='#366672', mtealdk='#274a54', carpet='#2f5863', carpetdk='#254750', carpetlt='#44707a', mceil='#77707e', aptwall='#a29598', aptwalldk='#85787c', aptceil='#8e7565', aptfloor='#8d8286', aptfloor2='#9a8478', rust='#c8603f', rustdk='#a14a33', rugcor='#d3705a', rugsun='#e8a55e', cream3='#efdcae', lattice='#666a88', latticedk='#4e5068', brass='#d9a441', cityg='#4a5a4a', cityp='#6d6684', citytr='#4f7352', citytr2='#5f8a5c', citytrdk='#3d5b47', tow1='#a19a9e', tow1lt='#b5adb0', tow1dk='#7d767b', tow2='#a59a98', tow2lt='#b9aeaa', tow2dk='#807573', tow3='#8f90a4', tow3lt='#a3a5b6', tow3dk='#6d6e86', soap='#bfe3e0', towel='#f1d6c8', milk='#f2ead9',
    rail='#e7dcc8', raildk='#b9a99a', sun='#f6bd23', sundk='#d2901a', cloudlt='#e4e2f2', cloudc='#b9b8d8', clouddk='#8f90bb', quill='#7f9be0', quilldk='#5f78c0', cardi='#d9a23a', lento='#d99a72', lentodk='#b97a58', bix='#9a78d0', bixdk='#7a5ab0', bern='#6a8f86', bernlt='#8db3a0', berndk='#4f7270',
    # Meridian residents
    zib='#d3d64a', zibdk='#aeb338', bobble='#f08a4a', pyjama='#b7a2dc', pyjamadk='#8d78bd', slipper='#e07a68',
    frill='#c07fd0', frilldk='#9558ab', frilltip='#f0a0c4', frill2='#a985dc', frill2dk='#7a5cb4', frill3='#d98ac0', frill3dk='#b0609a', maroon='#8c3b4c', maroondk='#6d2c3c', khaki='#c2a476', khakidk='#a0855c',
    fern2='#4fa596', fern2dk='#357d74', frond='#2f7a6a', frondlt='#8cd0a4', cargo='#6d7a48', cargodk='#566138', fern3='#7f8fd8', fern3dk='#5c6ab4', frond3='#c9a0e0', plumcoat='#6b4470', plumcoatdk='#533358',
    obb='#5f93b8', obbdk='#457595', obbbelly='#8fbcd2', navyshirt='#38406e', navyshirtdk='#2b3158',
    colonel='#a9cbb0', coloneldk='#7fa58c', whisker='#b9583a', towelc='#efe4d4', towelstripe='#3f5f9a', ribbon1='#4b6aa8', ribbon2='#c23b3c',
    # number one's box room, and the pizza robot
    early='#ee7f56', earlydk='#d05c3f', earlyhair='#6b3550', earlyjkt='#3f6fb0', earlyslv='#efe2c8', earlypj='#e9dcc8', earlypj2='#7fb0c8', earlysock='#f2c94a', earlyshoe='#34b3a6', earlypack='#7a62b0', earlypack2='#5f4a92',
    presto='#d8433f', prestodk='#ab2f35', prestowh='#f3ead8', prestoscr='#241b33', glove='#f6f0ea', melon='#6fa34a', melondk='#47763a', melonlt='#c9dd8a', toast='#d9954a', toastin='#f0c987',
    fig='#efb63c', figdk='#c9902a', barista='#4f827d', baristadk='#396460',
    # the verge: umbrella trees, tulip lamps, strap leaves; and the tram
    cap='#5b63b8', caplt='#8b95de', capdk='#3d437f', cap2='#4f8a81', cap2lt='#84c0ab', cap2dk='#33605c', pale='#c9a8b4', paledk='#a07f92', tulip='#d8604f', tulipmd='#f08a62', tuliplt='#ffd08a', blade='#8a9c4d', bladedk='#55653b', blade2='#697940', blade2dk='#42512f', tram='#eaa723', tramdk='#b87515', tramlt='#ffd25a', shade='#6b3f2a', edge='#4f827e', edgedk='#396461', edgelt='#6fa39c',
    # Saturnino's, upstairs
    satfloor='#bd9c89', satfloor2='#ab8a78', satfloordk='#957868', satstone='#a59388', satstonelt='#bda99b', satstonedk='#84736a', satteal='#205d61', sattealdk='#17434a', satteallt='#31797a', satred='#d14a35', satreddk='#a53626', satredlt='#e3624b', satseat='#1c6b6d', satseatdk='#145254', satceil='#ead4b2', satceil2='#d9bf9a', satbrass='#d8a13f', sattable='#e0c8a8', satcream='#f2e0c1', satglow='#fff1a4',
    # the other neighbourhoods. The Rim: deep water, boat varnish, and rope in the colour you can see from a rescue ship
    rima='#3d7076', rimalt='#578d8f', rimadk='#27505a', rimb='#dcc7a4', rimblt='#ecdcbc', rimbdk='#b69e7e', rimc='#6e4a72', rimclt='#8d6690', rimo='#e27c3c', rope='#e8a552', ropedk='#b9762f',
    # Habitat District: painted by people who were going somewhere
    haba='#ecb540', habalt='#f7cd6c', habadk='#c08b28', habb='#e2705a', habblt='#f0957c', habbdk='#b74f3e', habc='#68aac8', habclt='#8fc6da', habcdk='#46819f', habd='#86bd99', habdlt='#a9d6b7', habddk='#5e9575', habcream='#f0dfc0', habcreamlt='#f9ecd2', habcream2='#cdb893', plank='#c79869', plankdk='#9a6c45', floaty='#4c7390',
    # Old Perigee: whatever was left over, and copper on top
    ox='#93473f', oxlt='#b06457', oxdk='#6c322e', och='#c2924a', ochlt='#d9ae66', ochdk='#94692f', bot='#3b6450', botlt='#557f69', botdk='#284739', pla='#d2b896', plalt='#e6d0b0', pladk='#aa9070', verd='#6fa792', verdlt='#98c6b2', verddk='#4b7f6d', oldwood='#74482f', oldwooddk='#53321f', cobble='#8c7873', cobbledk='#6d5c59',
    # Comet Lane: undercoat, and the orange that means somebody will be back on Monday
    prim='#a99fbe', primlt='#c6bdd7', primdk='#80769a', mnt='#a2cdb4', mntlt='#c0e0cc', mntdk='#76a389', hzo='#ee8a30', mud='#7b5f54', mudlt='#947466', muddk='#64493f', plas='#67ae4c', plaslt='#83c465', plasdk='#4b8a38', newroad='#5d5966',
    # Celestial Heights: ivory, midnight, and a grass that has its own barber
    ivo='#e3d3b8', ivolt='#f1e5cf', ivodk='#bca98f', mid='#31457a', midlt='#4d64a0', middk='#202e56', clip='#4f7a3c', cliplt='#7fa654', lawnp='#587f3c', lawnp2='#6f984a', pool='#3b86a8', poollt='#7cc0d4',
    # Aurora Gardens: the inside of a shell, and everything that will grow in one
    aur='#cfaca6', aurlt='#e4c8bd', aurdk='#a5847f', aurin='#f0cd8a', lawng='#5d8b4b', pond2='#3c7f93',
    # big soft shapes (loaf.py): one colour to a house, one colour of frame for everybody, and a floor that stays out of the way
    hwcream='#e6d0b1', hwcreamlt='#f3e2c8', hwcreamdk='#c5ab8f', hwbutter='#eccb7e', hwbutterlt='#f8dd9c', hwbutterdk='#c9a660', hwpeach='#e9ad8b', hwpeachlt='#f6c6a8', hwpeachdk='#c58a6d', hwrose='#dd98ad', hwroselt='#efb4c4', hwrosedk='#b9778e',
    hwlilac='#b4a5da', hwlilaclt='#ccc0ea', hwlilacdk='#9182ba', hwsky='#98bcdf', hwskylt='#b6d2ee', hwskydk='#7699be', hwmint='#9fcdb6', hwmintlt='#bfe0cd', hwmintdk='#7ca994', hwpista='#c3cc84', hwpistalt='#d9dfa4', hwpistadk='#9fa866',
    frm='#f4ead6', frmdk='#a48fae', bump='#54478a', bumpdk='#40366c', garage='#7a5f86', tunnel='#d9a985', pave='#a79ccb', pavedk='#8a7fb1', street='#7e76b3', streetdk='#6b639e', kerb='#c3b8df', felt='#6fa05f', feltdk='#56814b', leafy='#3f9079', leafylt='#67b592', leafydk='#2f7161', spar='#8f86b8', spardk='#6f669a',
    # what homes are really made of (craft.py): hulls first, then everything that gets put in one
    craft='#afc0cb', craftlt='#c4d2da', craftdk='#8293a4', craftb='#6c9dad', craftblt='#8bb6c1', craftbdk='#4f7c8d', crafto='#dc8a52', craftolt='#e8a671', craftodk='#b2693c', craftt='#5f9a9c', crafttlt='#7fb3b2', crafttdk='#457779',
    trim='#dde2e6', trimlt='#eff2f4', trimdk='#8e99a8', seal='#39425c', sealdk='#2b3248', seam='#63708a', glowwarm='#ffe3a8', glowcool='#bfeaf2', glowred='#ff8f78', glowteal='#8ef0dc', glowdoor='#f3cf90', glowoven='#f59a55', glowamber='#ffb766', ice='#a9cbd8',
    # things that grow here
    aliena='#3e9583', alienalt='#69bd9f', alienadk='#28665f', alienb='#5b8fa6', alienblt='#8bbac6', alienbdk='#3c6480', alienc='#8b83c4', alienclt='#b3abdf', aliencdk='#5d5696', aliend='#cf8a5a', aliendlt='#e6b07f', alienddk='#9b5d40', aliene='#9fb45a', alienelt='#c6d283', alienedk='#6c8046', barka='#6d6480', barkadk='#4c4560', barkb='#8d8596', glowbud='#a8f0d6', glowseed='#ffd9a0', slidey='#f2bd55',
    enam='#dc5f49', enamlt='#ec8468', enamdk='#b3473c', enamt='#2f8a93', enamtlt='#58b0b2', enamtdk='#226a74', enamc='#eee6d6', enamcdk='#c9beab', enamy='#e6ab45', enamydk='#bf8733', enaml='#a9a3cf', enamldk='#827cac', enamb='#5a7fae', enambdk='#446490',
    deckin='#67748a', deckinl='#7d8a9c', deckink='#a8b3b8', deckinb='#6d7f93', deckinp='#8a86a6', deckinw='#8fc0bd', deckindk='#525e75',
    cabinh='#b2bbc7', cabinhl='#4f8791', cabinl='#bcc5ca', cabinll='#7a93a8', cabink='#bccac8', cabinkl='#8db4b1', cabinb='#86adb8', cabinbl='#4b6f8c', cabinp='#adabce', cabinpl='#8f89b8', cabinw='#a9ccc8', cabinwl='#5fa9a6', cabinc='#9ba7b8', cabinr='#aab4c1', cabinn='#323c5a', cabinck='#a9b5c0',
    plush='#d8614c', plushlt='#e98a6e', plushdk='#b04a40', plusht='#2f8089', plushtlt='#5fb0ad', plushy='#e2a645', plushb='#5d86a6', plushl='#9d97c8', plushc='#e8dfcf', plushn='#3b4a72', shelfin='#b07d58', shelfindk='#8c6044', chalk='#a8a697',
    rmcream='#cfc7b0', rmcreamdk='#aea58d', rmmint='#9dc0b1', rmmintdk='#789c8e', rmblue='#8faac2', rmbluedk='#6c879f', rmlilac='#aba6cd', rmlilacdk='#8782a9', rmrose='#c99b95', rmrosedk='#a47872', rmsage='#aab795', rmsagedk='#869371', rmteal='#6aa5a4', rmtealdk='#4b8282', rmgrey='#b2bbc1', rmgreydk='#8c959c', rmochre='#cfa763', rmochredk='#a98344', tuft='#6fa060', tuftlt='#85b56f', cabing='#a4bccc',
    craftp='#e0a75f', craftplt='#efc283', craftpdk='#ab7b42', craftr='#b8573f', craftrlt='#cf7357', craftrdk='#8c3f30', bent='#a96f46', bentlt='#c58e61', bentdk='#7c4e31', curta='#d9973b', curtalt='#ebb562', curtb='#c4604c', curtblt='#dc7f69', curtc='#6e9f95', curtclt='#8fbcb0', skcream='#c0674b', skbutter='#ad5a39', skpeach='#9c4a43', skrose='#874460', sklilac='#5b4a80', sksky='#e9d9b4', skmint='#3f7c69', skpista='#6e783e', skgrey='#7b6a63', paperline='#c9a878',
)
NAMES = list(PAL)
IDX = {n: i for i, n in enumerate(NAMES)}
def rgb(n):
    h = PAL[n].lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
