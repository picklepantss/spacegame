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
    chrome='#b9b6cc', chromedk='#7f7b98', chromelt='#dedbe8', neonpink='#ff7fb0', neonteal='#7ff0dc', neonamber='#ffc64d', bulbon='#fff0b0', screenblue='#8fb8f0', foam='#f4eef6', tubcol='#efe3dc', grape='#8a5fc0', lime='#a8cc4a', limedk='#86a838', peach='#f2b28a', sky='#6aa2dc', skydk='#4b7cb8', rust='#b8603c',
    farhull='#4b4964', farhull2='#5b5674', farlit='#ffc83c',
)
NAMES = list(PAL)
IDX = {n: i for i, n in enumerate(NAMES)}
def rgb(n):
    h = PAL[n].lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
