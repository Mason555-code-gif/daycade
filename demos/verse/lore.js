/* =========================================================
   Echo — lore for every part of the cave (shown when you tap a section or layer in your log).
   Layers −5 and −6 quote the Backrooms Wiki (CC BY-SA 3.0), credited on each entry.
   Everything else is written for Echo.
   ========================================================= */
window.ECHO_LORE = {
  sections: {
    over: {
      meta: 'Stage one · from the coast down to the Core',
      text: [
        'The Overworld is the part of the cave that’s actually on maps. It starts at a sea cave on the coast and goes down through nine areas until it reaches the Core.',
        'Locals have always called it the Echo, because anything you shout into it comes back. If you shout a rhyme, it pulls you one step further down. Nobody really knows why it works, but it’s how everyone who has reached the bottom got there.',
      ],
    },
    under: {
      meta: 'Stage two · ten layers, numbered −1 to −10',
      text: [
        'There’s a crack in the floor under the Core. Below it is the Underworld: ten layers, numbered −1 down to −10.',
        'None of them look like a cave any more. Each one is a completely different place, and nobody has a good explanation for how they ended up stacked on top of each other. Getting in costs you a quarter of your fuse.',
      ],
    },
    lim: {
      meta: 'liminality /ˌlɪmɪˈnalɪti/ · noun',
      text: [
        '<b>1.</b> Being in between, on a threshold: you’ve left where you were but haven’t arrived anywhere yet. From the Latin <i>līmen</i>, “threshold”.',
        '<b>2.</b> In anthropology, the middle stage of a rite of passage, after someone has left their old role but before they’ve taken on the new one.',
        '<b>3.</b> Online, the feeling you get from a <i>liminal space</i>: a place built for passing through, like a hallway, an airport at night or a school in the holidays, when it’s empty and quiet but the lights are still on.',
        'In Echo, Liminality is everything under the Underworld. There are 24 spaces, one for each letter of the Greek alphabet from α to ω. Once you get through ω you start again at α+1.',
      ],
    },
  },
  zones: {
    entrance: { meta: 'The Overworld · 0 m', text: [
      'A sea cave on a grey stretch of coast. At high tide the water comes right into the mouth and you can hear it booming further in.',
      'Fishermen used to shout their names into it for luck before they went out. These days it’s mostly kids doing it.',
    ] },
    bats: { meta: 'The Overworld', text: [
      'The first big chamber is full of bats, thousands of them hanging from the ceiling. The floor is exactly what you’d expect under that many bats, so watch your step.',
      'They mostly ignore people. Cavers say they get restless when someone starts rhyming, and that it’s a good sign when they do.',
    ] },
    ore: { meta: 'The Overworld', text: [
      'The walls in this tunnel are full of seams of gold, copper and quartz, plus a few minerals nobody has managed to name.',
      'People mined it for about a hundred years. The odd thing in the old survey notes is that seams they’d already cleared out kept turning up again a few weeks later.',
    ] },
    mine: { meta: 'The Overworld', text: [
      'An old mineshaft cut straight down through the rock. The timber supports, the ladder and an ore cart (still half full) are all still here.',
      'The mining company shut it down suddenly and never said why. The last entry in the shift log mentions the floor cracking near the east ladder, with a purple light coming through.',
    ] },
    gems: { meta: 'The Overworld · not on any map', text: [
      'This is under the mineshaft’s cracked floor. The whole chamber is covered in crystals, mostly purple, with some blue, pink and green.',
      'They hum when someone talks near them, and louder when it’s a rhyme. It isn’t on the mining company’s maps, which is why everyone calls it the secret gem cave.',
    ] },
    stal: { meta: 'The Overworld', text: [
      'A tall, wet hall full of stalactites and stalagmites. In places they’ve grown long enough to meet in the middle and turn into columns.',
      'Water drips everywhere. The pool at the bottom is a lot colder and deeper than it looks, so don’t try to wade across it.',
    ] },
    magma: { meta: 'The Overworld', text: [
      'This is where it gets hot. Magma bubbles in rock basins, and a slow lava fall comes down one wall.',
      'The miners put the DANGER sign up. Further down, someone has scratched KEEP RHYMING into the rock, and nobody has ever owned up to that one.',
    ] },
    ruins: { meta: 'The Overworld', text: [
      'The remains of something that was down here long before the mine: broken columns, vines, and symbols carved all over the walls that glow green when a rhyme goes past.',
      'The best guess is that whoever built it came down here for the echo, the same as everyone else.',
    ] },
    core: { meta: 'The Overworld · the bottom', text: [
      'A big violet crystal floats in the middle of this chamber, turning slowly. The rest of the cave seems to run off it.',
      'For a long time this was thought to be the deepest point. Then the floor under it started to crack, and the crack glows red.',
    ] },
    code: { meta: 'The Underworld · layer −1', text: [
      'Once you drop through the crack, the cave stops looking like rock. The walls are black and covered in green text that keeps scrolling: brackets, numbers and bits of what look like instructions.',
      'People who have spent a while here say you can sometimes spot a line that matches something further up, like the bat cave. It’s probably best not to touch any of it.',
    ] },
    glitch: { meta: 'The Underworld · layer −2', text: [
      'The code starts breaking down here. Colours slide sideways, blocks flicker in and out, and old error windows keep popping up on the walls.',
      'They all say ECHO_OVERFLOW. Nobody knows what it means, but it has been saying it for a long time.',
    ] },
    hell: { meta: 'The Underworld · layer −3', text: [
      'Fire, chains, and cracked rock glowing from underneath. It looks like every picture of hell you’ve ever seen mixed together.',
      'It’s hotter than the magma pools and the noise never stops. Most people get through it as fast as they can.',
    ] },
    atlantis: { meta: 'The Underworld · layer −4', text: [
      'A city underwater: white columns with gold trim, seaweed, shoals of fish, and light coming down from a surface you can’t see.',
      'One theory is that the same people built the ruins in the Overworld before their city sank. The columns are carved in the same style, so it isn’t a bad theory.',
    ] },
    backrooms: {
      meta: 'The Underworld · layer −5 · Level 0 & the Pitfalls',
      quote: 'You awaken to the grating sound of buzzing fluorescent lights and the rancid stench of soggy carpet. A barren, sprawling maze stretches before you, insidiously yellow, frustratingly random. You blink—the halls have changed their positions, still clinging to their vacant stillness.',
      text: [
        '<b>Survival difficulty: Class 1.</b> Safe. Secure. Unconfirmed entities.',
        'Level 0, often nicknamed “The Yellow Hell”, is a maze that looks like the back rooms of an office or a shop, with sickly yellow wallpaper and damp, mouldy carpet. It’s where people end up when they “slip through the soft creases of reality”. It is the first level of the Backrooms, “and often the last for those who find their way in”. The layout changes as you walk through it.',
        '<b>The Pitfalls.</b> Deeper in, the floor opens up into pits: “They tend to be pitch black, and light generally cannot penetrate more than a few feet into the darkness… they appear in close groups and form in a grid pattern.” Nobody knows what happens to people who fall in. None have reported doing so and surviving.',
        '“…I don’t think the holes lead anywhere.”',
      ],
      src: 'Quoted from <a href="https://backrooms-wiki.wikidot.com/level-0" target="_blank" rel="noopener">“Level 0 - Threshold”</a> by DivineAtlas, DrAkimoto and RobertGoerman, from the Backrooms Wiki. Licensed under <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.',
    },
    poolrooms: {
      meta: 'The Underworld · layer −6 · Level 37, “Sublimity”',
      quote: 'You feel a calming sensation.',
      text: [
        '<b>Survival difficulty: Class 0.</b> Safe. Unsecure. Devoid of entities.',
        'Level 37 is “an expansive complex of interconnected rooms and corridors submerged in undulating, lukewarm water.” Nearly every surface is white ceramic tile, “eerily pristine in condition, all identical to one another.” The rooms are much too big to be real swimming pools. Pillars stick up out of the water, the light comes from odd angles, and some staircases lead straight down into deep water.',
        'There’s Epsom salt in the water, along with some compounds nobody has identified, and soaking in it is very relaxing. The water ripples constantly even though nothing disturbs it (some people think the place is so big it has its own tides). Sound is strange too: voices come out muffled and noises cut off too early.',
      ],
      src: 'Quoted from <a href="https://backrooms-wiki.wikidot.com/level-37" target="_blank" rel="noopener">“Level 37 - Sublimity”</a> by egglord, from the Backrooms Wiki. Licensed under <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.',
    },
    void: { meta: 'The Underworld · layer −7', text: [
      'Below the Poolrooms the water drains away and there’s just space: stars, planets with rings, drifting rocks, and clouds of pink and blue gas.',
      'It’s the quietest place in the Underworld. There isn’t much for sound to bounce off, so your echoes come back very faint.',
    ] },
    clock: { meta: 'The Underworld · layer −8', text: [
      'Huge brass gears turn in the walls, steam pipes hiss, and pendulums swing right across the shaft. It looks like being inside a clock.',
      'One theory is that this is what keeps the cave’s time, fuses included. Nobody has found a way to check.',
    ] },
    sky: { meta: 'The Underworld · layer −9', text: [
      'A blue sky, underground. Clouds drift past, birds fly around, and little islands with grass and trees on them float in the air.',
      'It’s always mid-afternoon here. The birds never seem to land anywhere.',
    ] },
    sketch: { meta: 'The Underworld · layer −10 · the last one', text: [
      'The last layer looks like the inside of a sketchbook. Everything is paper and pencil, with doodles all over the walls. Pages have been ripped and taped back together in places.',
      'Someone has also been writing on the walls: arrows, tally marks, and things like TURN BACK and NO EXIT. The writing gets messier the further down you go. Right at the bottom of the page it says “don’t look for the exit”.',
    ] },
  },
  lim: [
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'An enclosed courtyard in the middle of a big hotel. Four wings of rooms look down onto a lawn that’s always freshly mown, under an overcast sky that never changes.',
      'Every curtain is closed except one. People who have tried to find that room again say it’s never in the same place. There’s a smell of chlorine, but no pool.',
      '<b>Entrances and exits:</b> most people arrive on a sun lounger. Climbing out of a ground-floor window just brings you back into the courtyard.',
    ] },
    { meta: 'Survival difficulty: Class 0 · Safe · Secure · No entities', text: [
      'A field of strawberries the size of footballs, under a very blue sky. The little houses on the hills are shaped like strawberries too, but their doors and windows are only painted on.',
      'It’s warm, it smells sweet, and somewhere a nursery rhyme is playing a bit too slowly. People get so relaxed here that they stop wanting to leave, so give yourself a time limit.',
      '<b>Entrances and exits:</b> falling asleep in the back of the car on a long drive.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Unsecure · Unconfirmed entities', text: [
      'A soft play area: foam blocks, a ball pit, padded walls and bright colours. The lights and the music are on, but there are no children and no doors.',
      'Balls from the ball pit sometimes turn up in places they couldn’t have rolled to. Don’t go into the ball pit. Nobody who has gone right to the bottom has come back up.',
      '<b>Entrances and exits:</b> the slide. It’s longer than it looks.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'A departures lounge late at night. Gates run down one side and a wall of windows down the other, with rows and rows of seats in between. The sun outside is setting, and it has been setting for as long as anyone has watched it.',
      'The signs show every flight as delayed or boarding, but nobody ever boards. An announcement plays every few minutes, calling a name that’s just too quiet to hear.',
      '<b>Entrances and exits:</b> boarding a flight. Nobody has reported back on where they go.',
    ] },
    { meta: 'Survival difficulty: Class 3 · Unsafe after dark · Entities present', text: [
      'A flat-pack furniture store that doesn’t end. The showrooms and warehouse aisles go on for miles, and the aisle numbers go up into the thousands.',
      'It’s safe during the day. At night the lights go out and the staff come out to restock the shelves. They’re tall, they don’t have faces, and they won’t let you leave the store, so find somewhere to hide before closing time.',
      '<b>Entrances and exits:</b> getting lost in a big store.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · Unconfirmed entities', text: [
      'A long hotel corridor with red patterned carpet, cream walls and little lamps between the doors. The room numbers go up, then down, then jump around.',
      'A TV is on behind some of the doors, always playing the same advert. Housekeeping trolleys are left in the hall with fresh towels on top.',
      '<b>Entrances and exits:</b> a door without a number. Knock first.',
    ] },
    { meta: 'Survival difficulty: Class 0 · Safe · Secure · Devoid of entities', text: [
      'A huge, open version of the Poolrooms. White tiles go off in every direction, the ceiling is too bright to look at, and a shallow pool starts a few steps in front of you and doesn’t seem to end.',
      'Sound is odd here: your own voice sounds like it’s coming from across the room. It’s very calm, and people tend to lose track of time.',
      '<b>Entrances and exits:</b> wading out into the pool. How far you have to go is different for everyone.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'A shopping centre after closing. There are two floors of shops with their shutters half down, a dry fountain, some plants, and a food court with the chairs stacked on the tables.',
      'Music is playing somewhere far off, and it gets louder as you walk away from it. The shop names change when you aren’t looking, and the YOU ARE HERE dot on the maps is never where you are.',
      '<b>Entrances and exits:</b> taking the escalator down when you meant to go up.',
    ] },
    { meta: 'Survival difficulty: Class 2 · Safe · Unsecure · Watched', text: [
      'A suburb made of the same house over and over: white walls, a red roof, a lawn, a picket fence and a mailbox, all the way down both sides of a road that runs straight to the horizon.',
      'Every mailbox has your surname on it, and the sprinklers all come on at the same time. If you knock, someone answers through the door, but it never opens.',
      '<b>Entrances and exits:</b> walking home a different way from usual. To get out, you have to find a house that’s different from the rest.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'A school corridor in the summer holidays: a polished floor, lockers, a trophy cabinet and posters for a dance that already happened. The bell still rings on the hour.',
      'Through the little window in every classroom door you can see the same empty classroom with one chair pulled out. Your old locker combination works, but don’t open the locker.',
      '<b>Entrances and exits:</b> going back for something you forgot after everyone has gone home.',
    ] },
    { meta: 'Survival difficulty: Class 2 · Unsafe · Secure · Unconfirmed entities', text: [
      'An underground car park with concrete pillars, oil stains and orange lights that hum. The level numbers keep counting down past where they should stop.',
      'About every forty spaces there’s the same car, unlocked, with a warm engine. Every exit sign points to a ramp going down.',
      '<b>Entrances and exits:</b> forgetting which level you parked on.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'An underground platform with tiled walls, benches, a yellow line and a sign saying NEXT TRAIN 1 MIN. It has said 1 MIN for as long as anyone has been there.',
      'Warm air blows out of the tunnel like a train is coming. The station name on the wall is spelled differently every time you look back at it.',
      '<b>Entrances and exits:</b> falling asleep on the last train and missing your stop.',
    ] },
    { meta: 'Survival difficulty: Class 0 · Safe · Secure · No entities', text: [
      'A launderette at 3 a.m., with rows of machines, plastic chairs, a vending machine and a strip light that won’t stop flickering. One dryer is always running, with something going round inside it.',
      'It’s warm and smells of fabric softener, so a lot of people sleep here. They usually wake up to find their clothes have been folded.',
      '<b>Entrances and exits:</b> waiting for a wash to finish.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · Unconfirmed entities', text: [
      'An open-plan office at night. Cubicles go on in long rows, the monitors are all on their screensavers, and a water cooler gurgles about once an hour.',
      'Every desk has the same mug and the same family photo, turned to face the wall. Phones ring somewhere and stop just before you get to them. The motion-sensor lights only seem to come on behind you.',
      '<b>Entrances and exits:</b> staying late at work.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'A petrol station on its own by a road at night. There’s a lit canopy, four pumps and a small shop with the door propped open and nobody at the till.',
      'Nothing has ever driven down the road in either direction. The prices on the sign change when you look away, nothing in the shop has a price on it, and the shelves never empty.',
      '<b>Entrances and exits:</b> pulling over to ask for directions.',
    ] },
    { meta: 'Survival difficulty: Class 2 · Safe · Unsecure · No entities', text: [
      'A concrete stairwell like the ones in car parks and office blocks: grey steps with yellow edges, a metal handrail, and a fire door and a light on every landing. It only goes down.',
      'Each landing has a floor number painted on the wall, and the numbers keep going up. People who tried walking back up say it took just as long and they ended up on the same landing.',
      '<b>Entrances and exits:</b> taking the stairs because the lift was out of order.',
    ] },
    { meta: 'Survival difficulty: Class 2 · Safe · Unsecure · Unconfirmed entities', text: [
      'A hospital corridor at night, with pale green walls, handrails, blue doors and a bed parked against the wall.',
      'The tannoy keeps calling doctors to wards that aren’t signposted. A heart monitor is beeping somewhere, and it beeps in time with your pulse.',
      '<b>Entrances and exits:</b> visiting after visiting hours have ended.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · Unconfirmed entities', text: [
      'A cinema screen with rows of red seats and glowing exit signs. The screen shows nothing but white.',
      'Walking down the aisle doesn’t get you any closer to the screen. All the seats are folded up apart from one, and every now and then there’s a sound like a whole audience laughing.',
      '<b>Entrances and exits:</b> staying in your seat after the credits.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Unsecure · No entities', text: [
      'An indoor waterpark with plastic palm trees, slides in bright colours and a wave pool that’s switched off. The water and the air are both warm, and the lifeguard’s chair is empty.',
      'Every slide comes out at the top of another slide. Nobody has found one that ends in a pool yet.',
      '<b>Entrances and exits:</b> going down a slide with your eyes shut.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'A bowling alley under black light, with neon on the carpet, a jukebox and rental shoes on the shelves.',
      'Every lane is in the middle of a game, on the tenth frame, with names on the screens you might recognise. The pins reset on their own. Every few minutes you hear a ball rolling down a lane, but you never see it.',
      '<b>Entrances and exits:</b> bowling a strike on the last lane.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · No entities', text: [
      'Rows of arcade machines, all switched on and playing their demo screens. Tickets are all over the floor.',
      'Every machine’s high-score table has your initials at the top. The prizes in the claw machine are things people have lost in other parts of the cave.',
      '<b>Entrances and exits:</b> putting in your last coin.',
    ] },
    { meta: 'Survival difficulty: Class 2 · Unsafe · Secure · No entities', text: [
      'A two-lane road tunnel lit by orange lamps. You’re walking, but the lamps go past overhead like you’re in a car on the motorway.',
      'The emergency phones ring as you walk past them. The tunnel bends gently, so you can never see the end, and there are no exit signs.',
      '<b>Entrances and exits:</b> driving at night until you stop recognising the road.',
    ] },
    { meta: 'Survival difficulty: Class 1 · Safe · Secure · Unconfirmed entities', text: [
      'A supermarket after closing. The freezers hum, the shelves are full, and everything has the same plain white label.',
      'The tannoy says the store is closing in five minutes. It has been saying that for a long time. Now and then one of the tills beeps with nobody there.',
      '<b>Entrances and exits:</b> going back for one thing you forgot.',
    ] },
    { meta: 'Survival difficulty: Class ? · Unknown', text: [
      'A white floor and white light from everywhere. Nobody has ever reached a wall or a ceiling. It’s completely silent, and it’s the only place in the cave where your voice doesn’t echo at all.',
      'There’s a door standing on its own in the distance, and it gets closer the further down you go. Going through it takes you back to α+1, and everything starts again.',
      '<b>Entrances and exits:</b> the door is the only way out.',
    ] },
  ],
};
