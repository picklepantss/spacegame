# Living World

The long-term direction for the characters and the world of Cul-de-Space: character intelligence, cartoon expressiveness and living world simulation.

Part one is the master directive, word for word (only the headings were turned into Markdown). Part two says what exists today, what doesn't, and what comes next. Keep part two up to date whenever a system lands.

- [Part one: the directive](#part-one-the-directive)
- [Part two: where we are](#part-two-where-we-are)

# Part one: the directive

This is an extremely important creative and technical
direction for our game.

Please read this entire document carefully and preserve
it in the repository as LIVING_WORLD.md.

Review our existing implementation before making changes.
Build upon successful systems and preserve all ongoing
neighborhood and architectural development.

This document describes our long-term ambition and
provides an initial implementation roadmap.

## 1. THE CREATIVE VISION

We want to capture the feeling of actually living inside
an early-2000s animated television cartoon.

Our inspirations include the everyday suburban
science-fiction atmosphere, expressive physical comedy,
friendships, humor, mystery and emotional warmth of
classic space cartoons.

Imagine watching an animated cartoon in which the
characters have their own lives, personalities, families,
routines, relationships, problems and adventures.

Now imagine being able to freely walk around inside
that cartoon and participate in its universe.

That is the experience we want to create.

Our game should combine:

- PS2-era cartoon visual charm.
- Modern expressive character animation.
- Intelligent autonomous residents.
- Physical comedy.
- Spontaneous environmental events.
- Rich social relationships.
- Persistent memories.
- Everyday domestic life.
- Environmental storytelling.
- Episodic adventures.
- A believable fictional civilization.
- A strong sense of belonging.

The world should be enjoyable even when the player
is doing absolutely nothing.

Preserve the successful personality of the current
implementation, especially the humor, character designs,
robots, alien vegetation, moving traffic, school shuttle
passengers and existing NPC interactions.

## 2. THREE FUNDAMENTAL LAYERS OF ALIVENESS

Every important character should eventually operate
through three interconnected layers:

**INTELLIGENCE**
What they want, think, remember, notice and decide.

**PHYSICAL PERFORMANCE**
How they move, gesture, interact, struggle, balance,
react and perform their activities.

**EMOTIONAL PERFORMANCE**
How they communicate their thoughts and feelings
through facial expressions, posture, eye movement
and species-specific anatomy.

A character walking to a destination should be capable
of expressing excitement, exhaustion, embarrassment,
urgency or frustration through the way they walk.

Everyday activities should provide opportunities
for character acting.

## 3. EXPRESSIVE CARTOON ANIMATION

Develop a reusable cartoon animation framework based
on traditional animation principles.

Support:

- Anticipation.
- Squash and stretch.
- Follow-through.
- Overlapping action.
- Secondary motion.
- Exaggeration.
- Expressive silhouettes.
- Asymmetric poses.
- Overshooting and settling.
- Weight shifting.
- Dynamic balance.
- Comedic timing.
- Sudden acceleration.
- Exaggerated deceleration.
- Emotional posture.
- Controlled physical improvisation.

Build upon the existing procedural character rigs.

Use a combination of:

- Authored animation sequences.
- Procedural animation.
- Inverse kinematics.
- Animation blending.
- Additive animation layers.
- Targeted bone controls.
- Secondary motion systems.
- Spring-based animation.
- Hand and foot placement.
- Context-sensitive poses.

Select techniques appropriate to each character.

Maintain convincing physical contact with objects
and the environment.

Keep cosmetic exaggeration independent from gameplay
collision where necessary.

## 4. SIMULTANEOUS AND OVERLAPPING ACTIONS

This is a particularly important requirement.

Characters should be capable of performing several
compatible activities simultaneously.

Examples:

- Walking while talking and gesturing.
- Running while putting on a backpack.
- Eating while walking.
- Adjusting clothing while answering a question.
- Looking backward while continuing forward.
- Walking backward while explaining something.
- Balancing groceries while opening a door.
- Running while waving to someone.
- Drinking while listening to a conversation.
- Continuing household chores while talking.
- Reading a comic while sitting on a moving shuttle.
- Hopping on one foot while putting on a shoe.

Develop independent animation control where useful
for the lower body, torso, hands, head, eyes, face
and secondary anatomy.

Limit conflicts between simultaneous actions using
priorities, bone masks and action compatibility rules.

Avoid robotic transitions where characters must
completely stop before performing every gesture.

## 5. PERSONALITY-DRIVEN BODY LANGUAGE

Give recurring characters recognizable physical
personalities.

For example:

**PLUNK**

- Relaxed, slightly clumsy movement.
- Exaggerated gestures.
- Occasionally loses his balance.
- Enthusiastic reactions.
- Expressive cheeks and body movement.
- Frequently distracted by food.
- Attempts to look innocent when caught.

**IRIS**

- Precise, impatient movement.
- Dramatic eye rolls.
- Skeptical pauses.
- Folded arms.
- Sarcastic gestures.
- Recognizable reactions to Plunk's behavior.

**HAM**

- Curious and energetic movement.
- Expressive side fins and spikes.
- Natural shifts between confidence and uncertainty.
- Reactions to discoveries.
- Context-sensitive idle behavior.
- Expressive player-controlled movement.

**SPROUT**

- Cheerful, purposeful movement.
- Excessive enthusiasm for gardening.
- Comically serious attitudes toward minor plant problems.
- Mechanical expressions of confusion and satisfaction.

**CRUMB**

- Obsessive attention to cleanliness.
- Frustration when someone creates a mess.
- Proud satisfaction after completing a task.
- Dramatic reactions to unexpected dirt.

Develop similar profiles for other recurring residents.

Characters should be recognizable through their movement
even before the player sees their faces.

## 6. ADVANCED FACIAL EXPRESSIVENESS

Facial animation is a major artistic priority.

Capture the emotional range and comedic acting
of traditional animated cartoon characters.

Inspect our existing facial system and extend it
through suitable procedural controls, rigged geometry,
morph targets, interchangeable facial shapes or
animated textures.

Support independent and combined control of:

- Upper and lower eyelids.
- Eye openness.
- Pupil size.
- Pupil position.
- Eyebrow height.
- Eyebrow angle.
- Eyebrow asymmetry.
- Mouth curvature.
- Mouth width.
- Jaw movement.
- Cheek expansion and compression.
- Blinking frequency.
- Head movement.
- Species-specific facial anatomy.

Preserve the appealing established character designs.

Avoid floating facial features, clipping, uncanny
realism and unstable expressions.

## 7. FACIAL EXPRESSION LIBRARY

Create a reusable expression library with varying
intensities and transitions.

Include:

- Neutral.
- Relaxed.
- Happy.
- Delighted.
- Excited.
- Curious.
- Intrigued.
- Confused.
- Suspicious.
- Mischievous.
- Smug.
- Sarcastic.
- Embarrassed.
- Nervous.
- Uncomfortable.
- Guilty.
- Frightened.
- Panicked.
- Shocked.
- Angry.
- Irritated.
- Disappointed.
- Sad.
- Exhausted.
- Bored.
- Concentrating.
- Trying not to laugh.
- Forced smile.
- Blank disbelief.
- Sudden realization.
- Affection.
- Genuine concern.
- Amazement.
- Sleepiness.
- Relief.

Allow expressions to evolve naturally during
a conversation or activity.

A character should be capable of experiencing multiple
emotions during a single sentence.

Use asymmetry and subtle imperfections to communicate
personality.

## 8. CARTOON REACTION SEQUENCES

Create reusable sequences with authored comedic timing.

**EXAMPLE: GUILTY PLUNK**

Plunk has secretly eaten Ham's pizza.

He smiles innocently.
His pupils slowly drift toward the empty pizza box.
He notices Ham looking at him.
His smile becomes uncomfortable.
A sweat droplet appears.
He slowly pushes the box behind him with his foot.

The entire joke should work without dialogue.

**EXAMPLE: IRIS HEARS SOMETHING RIDICULOUS**

She listens normally.
She stops moving.
She stares silently.
She performs a slow blink.
She looks toward Ham.
She sighs.
She walks away.

**EXAMPLE: SUDDEN PANIC**

A brief freeze.
Pupils shrink.
Eyes widen.
Mouth opens.
Body compresses in anticipation.
The character suddenly sprints away.
Their clothing and antennae follow behind.

**EXAMPLE: TRYING NOT TO LAUGH**

The character presses their lips together.
Their cheeks expand.
Their shoulders begin shaking.
They look away.
They briefly regain control.
They burst into laughter.

Develop varied timing and intensity according to
the character's personality.

Allow silence, anticipation and delayed reactions
to carry comedic meaning.

## 9. EYE CONTACT AND ATTENTION

Make characters appear mentally present.

They should:

- Look at whoever is speaking.
- Notice nearby friends.
- Follow moving objects with their eyes.
- Glance at unusual events.
- Occasionally become distracted.
- Avoid eye contact when embarrassed.
- Exchange meaningful glances.
- Look toward sounds and disturbances.
- Look at objects they are discussing.
- Briefly acknowledge the player passing by.

Eyes should often move before the head follows.

Use irregular blinking and small controlled eye
movements.

Avoid permanent staring, excessive twitching and
constant unnecessary motion.

Characters should also react while listening.

A conversation between three people should feel like
three active participants even when only one speaks.

## 10. SPECIES-SPECIFIC EMOTIONAL ANIMATION

Take advantage of our alien character designs.

Different species may express emotions through:

- Drooping antennae.
- Raised head spikes.
- Flexible side fins.
- Inflating cheeks.
- Contracting or expanding bodies.
- Wobbling anatomy.
- Different pupil shapes.
- Ear movement.
- Subtle changes in coloration.
- Tentacle gestures.
- Robotic digital expressions.
- Mechanical indicators.

For example, Ham's fins might droop when disappointed,
lift when excited or trail behind when sprinting.

A robot might display nervous blinking symbols,
a processing indicator or exaggerated digital eyes.

These behaviors should communicate emotions clearly
while maintaining individual character identity.

## 11. CARTOON PHYSICS AND PROP INTERACTIONS

Objects should participate in character performances.

Examples:

- A backpack bouncing during a sprint.
- A tower of pizza boxes wobbling during flight.
- Drinks sloshing inside cups.
- Grocery bags stretching under weight.
- A character struggling to carry a large object.
- A stack of books shifting dangerously.
- An umbrella turning inside out.
- A hat flying off during sudden acceleration.
- A dropped object bouncing unexpectedly.
- A robot trying to catch multiple falling objects.

Use lightweight procedural secondary motion and
controlled physics where appropriate.

Prioritize readability, timing and physical comedy.

Selectively introduce classic cartoon visual effects:

- Small dust puffs.
- Brief speed lines.
- Sweat droplets.
- Impact stars.
- Exaggerated anticipation poses.
- Occasional smear effects.
- Small motion accents.

Use these sparingly.

Maintain the existing clean PS2+ cel-shaded aesthetic.

## 12. AUTONOMOUS CHARACTER INTELLIGENCE

Develop a modular, offline-capable NPC decision system.

Combine utility AI, flexible schedules, behavior trees
or equivalent action systems, environmental awareness
and persistent character data.

Important characters should possess:

**IDENTITY**

- Name.
- Species.
- Age group.
- Household.
- Occupation.
- Personality.
- Interests.
- Fears.
- Habits.
- Speech style.
- Favorite activities.
- Favorite locations.

**DYNAMIC STATE**

- Mood.
- Energy.
- Hunger.
- Boredom.
- Social needs.
- Current concerns.
- Current intentions.
- Temporary emotions.
- Current activity.
- Short-term plans.

**RELATIONSHIPS**

- Family.
- Friendships.
- Trust.
- Familiarity.
- Rivalries.
- Affection.
- Shared experiences.
- Recent disagreements.

NPCs should have relationships independently
of the player.

## 13. AUTONOMOUS DAILY LIFE

Residents should eventually have believable daily
routines which can change according to circumstances.

They may:

- Wake up.
- Eat breakfast.
- Go to school.
- Commute to work.
- Visit friends.
- Buy groceries.
- Attend recreational activities.
- Visit Saturnino's.
- Play arcade games.
- Walk pets.
- Perform household chores.
- Watch television.
- Relax outside.
- Return home.
- Prepare for bed.
- Sleep.

Allow them to change plans, become distracted,
encounter friends or respond to unexpected events.

If an NPC invites Ham somewhere and Ham declines,
the NPC may continue with their plans anyway.

Avoid repeated patrol loops becoming obvious.

Use varied destinations, route choices, activity
durations, commitment periods and optional detours.

Characters should occasionally do absolutely nothing.

## 14. THE LIVING CARTOON EVENT SYSTEM

Develop a reusable framework for short, spontaneous
cartoon situations occurring throughout the world.

These events should feel like miniature animated scenes
that the player happens to encounter.

Each event may contain:

- Participating characters.
- Required locations.
- Required props.
- Trigger conditions.
- Setup.
- Anticipation.
- Physical performance.
- Reactions.
- Comedic payoff.
- Resolution.
- Variations.
- Cooldowns.
- Optional player participation.
- Possible persistent consequences.

These events should remain compatible with normal
player-controlled gameplay.

Avoid unnecessary cutscenes and camera interruptions.

The player should be able to observe, participate,
interfere or simply walk away.

Ensure events recover gracefully if interrupted.

## 15. SIGNATURE SCENE — THE SCHOOL MORNING

This is an important example of the atmosphere we
want to achieve.

Ham leaves his house in the morning.

His mother leans through the doorway reminding him
to take his lunch.

Across the street, his friend appears at an upstairs
window and shouts:

"I'M COMING!"

The friend disappears into the house.

An overloaded flying pizza delivery robot suddenly
races down the street carrying an absurdly tall
stack of pizza boxes.

The boxes wobble dangerously.

The robot tilts its body and frantically compensates
as one box nearly falls.

Gerald notices the robot and begins chasing it.

Mrs. Vandersloop gets pulled along behind him,
shouting for him to stop.

The friend bursts through the front door with an
open backpack, hopping along while putting on a shoe.

They catch up with Ham and continue talking while
walking beside him.

The school shuttle approaches.

Iris, already waiting at the stop, checks the time,
looks toward them and slowly rolls her eye.

All of this happens while the player remains in control.

Several actions overlap naturally.

The world temporarily feels like a fully animated
cartoon episode happening around the player.

This is a creative benchmark.

Develop the reusable capabilities that make scenes
like this possible rather than permanently scripting
the same scene every morning.

## 16. BACKGROUND COMEDY

Some of the funniest situations should happen without
drawing the player's deliberate attention.

Examples:

- During a serious conversation, a robot in the
  background struggles to retrieve a pizza box
  from a tree.

- A cleaning robot finishes cleaning just before
  someone walks across the floor with dirty shoes.

- A child secretly imitates an adult's gestures.

- A resident struggles to close an overpacked suitcase.

- An alien fruit escapes from a grocery bag.

- Two maintenance robots appear to disagree about
  how to repair something.

- A small delivery robot repeatedly attempts to
  reach a doorbell positioned too high.

- A neighbor wearing pajamas hurries outside to
  catch a departing delivery vehicle.

These details should reward observant players.

Do not explain every joke through dialogue or UI.

## 17. REACTIVE SOCIAL BEHAVIOR

Residents should respond to interesting events nearby.

Depending on their personality, current activity,
visibility and distance, they may:

- Stop and stare.
- Turn their head briefly.
- Laugh.
- Duck.
- Step aside.
- Exchange glances.
- Shout a warning.
- Offer assistance.
- Express concern.
- Become annoyed.
- Continue walking while observing.
- Mention the incident later.

Allow limited chains of reactions.

Example:

A delivery robot drops a package.
A pet grabs it.
Its owner panics.
A nearby child laughs.
A neighbor opens their window.
The robot attempts to recover its delivery.

Use reaction limits, cooldowns and prioritization
to prevent uncontrolled chaos.

## 18. MEMORY AND SOCIAL CONTINUITY

Develop persistent structured character memories.

Residents should remember meaningful events such as:

- Ham helping them.
- A broken promise.
- A shared adventure.
- A recent disagreement.
- A birthday.
- Receiving a gift.
- Witnessing a funny accident.
- Discovering a secret.
- Visiting a location together.
- Being embarrassed in front of classmates.

Memories should affect future behavior, dialogue,
relationships and invitations.

Distinguish between firsthand experiences, information
received from others and unknown information.

Avoid omniscient characters.

Meaningful events should have appropriate emotional
weight and duration.

Allow minor memories to fade naturally.

Preserve important story memories.

## 19. FRIENDSHIP AND SPONTANEOUS ACTIVITIES

Friendship is the emotional heart of the game.

Friends should occasionally initiate activities
without waiting for a mission.

Examples:

- Calling Ham.
- Knocking on his front door.
- Waiting outside his house.
- Inviting him to the arcade.
- Asking to visit the aquarium.
- Suggesting a sleepover.
- Asking for help with homework.
- Sharing a strange rumor.
- Inviting him to explore an unusual location.
- Bringing something interesting to show him.

Support companion behavior.

Friends should walk beside Ham, react to events,
talk while moving, occasionally run ahead,
wait for him and comment on their surroundings.

Their actions should reflect established personalities
and relationships.

## 20. THE WORLD SHOULD HAVE ITS OWN CULTURE

Develop a shared fictional civilization containing:

- Television programs.
- Cartoons.
- Ridiculous advertisements.
- Popular celebrities.
- Collectible toys.
- Trading cards.
- Comic books.
- School gossip.
- Childhood superstitions.
- Local legends.
- Alien sports.
- Strange snacks.
- Fashion trends.
- Holidays and celebrations.
- Community events.

Connect these cultural elements across different
locations and characters.

A toy advertised on television could appear in a shop,
become popular at school and eventually appear in
a friend's bedroom.

Characters should have individual opinions about
their culture and entertainment.

## 21. LIVING HOMES AND INTERIORS

Buildings should feel inhabited.

Examples:

- Families eating dinner through illuminated windows.
- Someone closing mechanical shutters.
- Children playing in apartment hallways.
- Television light flickering inside a bedroom.
- Residents collecting deliveries.
- Someone opening a window to investigate a noise.
- A parent calling their child inside.
- A neighbor arriving home from work.
- Residents entering elevators.
- Families gathering in communal lounges.
- Restaurant employees preparing to close.

Maintain continuity between exterior and interior
activity wherever practical.

A character seen watching television through a window
should be capable of answering the door when Ham knocks.

Interiors should change according to household routines,
time and story progression.

## 22. OPTIONAL LOCAL LANGUAGE AI

Develop character intelligence independently from
generative language models.

The full game must remain functional offline without
a generative AI model.

However, design an interchangeable interface for
future local language intelligence.

Investigate:

- Small sentence embedding models such as MiniLM.
- MNN-Pocket 0.3B.
- LiquidAI LFM2 350M.
- Qwen3.5 0.8B.
- LiquidAI LFM3 1.7B.
- Other suitable models available at implementation time.

Potential applications:

- Understanding free-text player conversations.
- Recognizing conversational intentions.
- Retrieving relevant character memories.
- Context-sensitive dialogue selection.
- Optional casual conversation generation.
- Personalized remarks.

Evaluate Transformers.js, ONNX Runtime Web,
WebGPU and WebAssembly support.

Benchmark actual performance alongside the running
Three.js game.

Investigate storage, memory, battery consumption,
latency and mobile Safari compatibility.

Use one shared inference system with separate
character contexts where appropriate.

Preserve authored dialogue for important narrative
scenes, memorable comedy and emotional moments.

The simulation remains authoritative over world state,
actions, inventory, relationships and story progression.

Generated dialogue must never independently invent
consequential events or alter gameplay state.

Do not introduce mandatory large AI downloads
or cloud dependencies.

## 23. NARRATIVE AND EMOTIONAL RHYTHM

The game should combine:

- Ordinary life.
- Friendship.
- Physical comedy.
- School experiences.
- Emotional moments.
- Adventure.
- Mystery.
- Wonder.
- Occasional melancholy.
- Comforting returns to everyday life.

Do not make every moment a joke.

Allow quiet evenings, sincere conversations,
lonely observation decks, peaceful neighborhood walks
and ordinary family dinners.

Preserve silence and stillness.

The contrast between calm everyday life and sudden
cartoon chaos is fundamental.

Avoid excessive visual stimulation.

## 24. PERFORMANCE AND SCALABILITY

The game targets desktop and mobile browsers,
particularly iPhone Safari.

Use multiple levels of simulation and animation detail.

**CLOSE CHARACTERS**

Full expressions, eye tracking, gestures, detailed
body animation, social interactions and decisions.

**MEDIUM-DISTANCE CHARACTERS**

Simplified expressions, movement and reduced-frequency
behavior updates.

**DISTANT RESIDENTS**

Abstract schedules, simplified movement and
event-based simulation.

**UNLOADED DISTRICTS AND INTERIORS**

Persistent character state, household activity and
relevant scheduled transitions without rendering
detailed models.

Restore believable activities and positions when the
player approaches.

Avoid running expensive AI continuously for every NPC.

Measure actual frame times, memory consumption,
animation costs and rendering performance.

Maintain compatibility with the current art pipeline,
navigation, collision and gameplay systems.

Prevent characters from becoming trapped, interrupting
critical story scenes or duplicating themselves.

## 25. INITIAL IMPLEMENTATION ROADMAP

Inspect our existing architecture and determine how
to introduce these capabilities incrementally.

Do not attempt to hardcode hundreds of individual
situations simultaneously.

Build reusable systems and demonstrate their quality
through polished representative examples.

**PHASE 1 — FACIAL AND PHYSICAL ACTING**

Begin with Ham, Plunk and Iris.

Develop an expanded expression library, eye tracking,
layered animation, expressive gestures and personality-
specific movement.

Create an expression and animation preview tool.

Demonstrate several short comedic reaction sequences
from multiple camera angles.

**PHASE 2 — THE PIZZA DELIVERY ROBOT**

Create the overloaded flying pizza robot.

Implement dynamic balancing, wobbling pizza boxes,
expressive digital eyes, exaggerated turns, panic,
recovery and surrounding NPC reactions.

Include ordinary deliveries and occasional comedic
variations.

**PHASE 3 — SPONTANEOUS FRIEND INTERACTION**

Implement the "I'm coming!" sequence using a suitable
friend's home and window.

The friend should emerge from the building in a hurry,
perform overlapping actions and catch up with Ham.

Demonstrate walking conversations.

**PHASE 4 — AUTONOMOUS SOCIAL LIFE**

Give Plunk, Iris, Pip, Sprout and Nino initial
personality profiles, flexible routines, preferences,
social reactions and simple persistent memories.

Demonstrate a spontaneous invitation to Saturnino's
that continues whether Ham accepts or declines.

**PHASE 5 — ENVIRONMENTAL EVENT SYSTEM**

Introduce a small library of reusable background
situations and reactive behavior.

Allow incidents to unfold without mandatory player
involvement.

**PHASE 6 — OPTIONAL LANGUAGE INTELLIGENCE**

Benchmark small local AI models separately and
determine which capabilities are practical.

Only integrate generative AI when it improves
the actual experience.

## 26. THE TEN-MINUTE BENCH TEST

Establish a repeatable development test.

Place Ham on a bench in a populated neighborhood.

Observe the world for ten in-game minutes without
moving or initiating interactions.

Evaluate:

- Do residents arrive and leave naturally?
- Do characters interact with one another?
- Do activities evolve?
- Do small situations unfold?
- Do characters express recognizable emotions?
- Does the player occasionally get acknowledged?
- Are there quiet intervals?
- Are repeated routes and dialogue becoming obvious?
- Does a second test produce meaningful variation?
- Is the world enjoyable to observe?

Also test interrupting activities, leaving the district,
returning later and interacting with residents.

Use these observations to improve the simulation.

## 27. DEVELOPMENT DOCUMENTATION AND REVIEW

Preserve this vision in LIVING_WORLD.md.

Document the implemented systems, incomplete systems,
technical limitations and development roadmap.

Before introducing major architectural changes,
inspect the existing code and identify reusable systems.

Preserve existing game functionality and current
neighborhood development.

Create development tools that allow us to inspect:

- Facial expressions.
- Character gestures.
- Emotional states.
- Current intentions.
- Relationships.
- Active behavior sequences.
- Environmental events.
- NPC memories.
- Performance costs.

When demonstrating animation improvements, provide
short gameplay recordings or sequential screenshots
where possible.

Actual movement and timing are essential to evaluating
this work.

Prioritize quality over the number of unfinished features.

## FINAL CREATIVE PHILOSOPHY

We are creating a cartoon universe where the player
never has to leave when the episode ends.

Imagine walking home from school while a friend
enthusiastically tells you about something ridiculous
that happened in class.

A delivery robot races past with an unstable stack
of pizzas.

Someone shouts from an upstairs window.

A neighbor struggles with an automatic garage door.

A spaceship quietly passes beyond the glass dome.

You arrive home to find your family preparing dinner.

Later that evening, your friend calls because they
have discovered something strange in the neighborhood.

An extraordinary adventure begins.

And tomorrow morning, life continues.

We want people to feel nostalgic for a childhood
they never actually experienced.

That is the soul of Cul-de-Space.

# Part two: where we are

## What was already here (and is being built on, not replaced)

| System | File | What it does |
| --- | --- | --- |
| Two-legged rig | `src/characters/actor.ts` `Biped` | Procedural walk and run with planted feet (IK), posed or hand-targeted arms (IK), sitting, squash spring, head aim independent of the body, springs on fins, antennae, spikes and backpacks |
| Other bodies | `Crawler`, `Blob`, `Slug`, `Chef`, `Bot` | Ten feet, no feet, one foot, four arms, wheels |
| Faces | `src/characters/face.ts` | Real eyelids over the eyeball, aimed pupils, irregular blinks, small eye movements, twelve drawn mouths, mouth flaps while talking |
| People | `src/characters/npc.ts` | Paths with stops, stepping round each other, looking at the player, spoken one-liners with cooldowns |
| Street life | `src/world/robots.ts`, `traffic.ts`, `crew.ts` | Porters delivering door to door, a bath in transit, Crumb and Sprout, a school shuttle full of children |
| Talking | `src/game.ts`, `src/gameplay/story.ts` | Live portraits, choices, conversation cameras |

## The acting system (phase 1)

Everything is in `src/acting/`. It works for any two-legged character; Ham, Plunk and Iris are the first three to have a full personality.

| File | What it does |
| --- | --- |
| `mouth.ts` | Mouth shapes as numbers (width, curve, opening, teeth, tongue, wobble), drawn by a shader, plus the cheeks and jaw that move with them |
| `expressions.ts` | 37 feelings. Each one lists only what it changes on the eyes, brows, mouth and posture, so any feeling can be weaker, stronger or half way to another |
| `facerig.ts` | Puts one face together every frame: the plain mood, the feeling over it, speech over that, and blinking. Every person in the game has one |
| `body.ts` | Gestures laid over walking, sitting or eating. A gesture is a list of poses and times; springs do the movement, so any of them can be interrupted |
| `clips.ts` | About fifty gestures, from a nod to a foot that has nothing to do with a pizza box |
| `profiles.ts` | Who they are: size and speed of movement, walk, resting face, hands while talking, habits, how they listen, how long they look at you |
| `performer.ts` | One person's acting: attention (eyes first, head after), talking with their hands, listening, small habits |
| `director.ts`, `scenes.ts` | Hand-timed scenes, written as a list of beats. Any scene can be interrupted and puts everybody back afterwards |
| `fx.ts` | Sweat drops, dust, stars, notes, steam: one draw call for the lot |

**Where it shows in the game.** Plunk and Iris act through every conversation and listen to each other. The first time you walk up, Plunk hides a pizza box. Left alone they trade looks, old stories and yawns, and a yawn can reach Ham if he is standing close by. Ham reacts to what people tell him, answers with his hands, perks up near things worth looking at, and has feelings about falling. Everybody else on the street uses the same faces when they talk.

**Trying things out.** The rehearsal room (pause menu, or `acting.html` in development) shows any feeling at any strength, any gesture, walks, lines and the five scenes, from any angle, slowed down or one frame at a time. `tools/actsheet.cjs` turns the same things into contact sheets and frame sequences.

**Adding to it.** A feeling is one line in `expressions.ts`; a character's own version of it goes in `profiles.ts` under `own`. A gesture is one entry in `clips.ts`. A line of dialogue takes any feeling by name, and an optional function that runs as the line starts. A new personality is one entry in `PROFILES` and a call to `npc.personality()`.

## People with an evening of their own (Meridian Towers)

The towers are the first place where nobody stands on a mark waiting for the player. Everything reusable is in `src/life/`; nothing in there knows about any particular person.

| File | What it does |
| --- | --- |
| `src/life/resident.ts` | `Resident`: decides what to do next, walks there, waits for the lift, sits, carries things, chats, goes home and comes out again. They look for a way round somebody in the way, say sorry, and in the end shuffle past |
| `src/life/nav.ts` | `Nav`: a walk map for a building with several storeys, made from the same walls the player bumps into. Routes keep off the furniture and step round people |
| `src/world/lift.ts` | `Lift`: calls, floors, doors, places to stand, and riders. The player and the residents use the same one |
| `src/gameplay/meridian.ts` | Who does what: each person's errands, what any two of them say to each other, and Zib's evening |
| `src/gameplay/travel.ts` | Going from one place to another by tube |

**An errand** is `{ id, want, rest, run }`: how much they'd like to do it right now, how long before it crosses their mind again, and a scene that does it. `want` can look at anything, so Wren only goes to the letterboxes when a parcel might be there, and nobody starts a chat when there is nobody to chat to. After an errand they choose again. Out of sight the errands carry on, but nobody spends time on their eyebrows.

**Company.** `follow` keeps somebody beside you, not in front of the camera, and takes the lift or the laundry chute to catch up. `go(..., { with })` waits for whoever is being led, and beckons.

**Adding somebody.** A model from `art/towers.py`, a card in `cast.ts`, a personality in `profiles.ts`, and a list of errands.

## Things that happen on Perigee Lane

The street has its own evening. Most of the time it's quiet. Every so often something happens to somebody, whether or not you're looking, and the people near it notice. The direction for this is in [ALIVENESS.md](ALIVENESS.md).

The phase after that is about living here: Ham's home first, then the family, then a friend. The direction is in [A_LIFE_OF_YOUR_OWN.md](A_LIFE_OF_YOUR_OWN.md); the plan and how far it has got are in [SATURDAY.md](SATURDAY.md).

| File | What it does |
| --- | --- |
| `src/life/incidents.ts` | `Incidents`: decides whether now is a good moment. Every incident says who it needs, how good a moment this is, and how long before it may happen again. Small, medium and big ones have separate quiet times; anything can be interrupted, and everybody is put back |
| `src/life/notice.ts` | `Notice`: tell it that something happened, how loud and how funny, and everybody within reach reacts by distance, line of sight, what they're doing and who they are, one after another rather than all at once |
| `src/life/temper.ts` | Temperament as numbers: energetic, anxious, mischievous, dramatic, sleepy, curious, grumpy, overconfident, shy, easily distracted |
| `src/life/bonds.ts` | `Bonds`: who likes whom, and small memories ("caught a box", "beat Early in a race"). Kept in the browser between visits, a few hundred bytes |
| `src/life/steer.ts` | `Steer`: takes somebody off their usual round, past the furniture and each other, and sees them back to it |
| `src/world/stack.ts` | A tower of boxes that leans, slips and settles; it can be loaded, tipped, caught and dropped |
| `src/world/presto.ts`, `melon.ts` | Presto and his face made of lights; a melon that would rather not be supper |
| `src/characters/early.ts` | Early, who is a `Resident` with a window, a staircase and one shoe |
| `src/gameplay/street.ts` | The place all of that meets: carrying things, saying things, greeting friends in passing, reacting to somebody running by |
| `src/gameplay/street-pizza.ts`, `street-late.ts`, `street-small.ts` | The incidents themselves |

**What can happen**

- *The pizza run.* Fourteen boxes, one trip. Presto nearly drops one, or does drop one, or does it perfectly and has nobody to tell. If you're underneath, you can catch it; then give it back, share it with Plunk and Iris, hand it in to Nino, or feed Gerald.
- *"I'M COMING!"* Early shouts from his window, loses to the stairs, bursts out hopping into a shoe, runs straight past you, and then tags along for a while. You can race him.
- *Smaller ones:* a melon escapes from Mr. Dreel's shopping; Mr. Dreel's door wants last week's password; Plunk falls asleep on Iris; a joke nearly takes Plunk off the bench; Gerald smells pizza and Mrs. Vandersloop goes with him; Mrs. Oort's laundry leaves; somebody waves at you and it wasn't you; Crumb hunts a flyer that is stuck to Crumb; Nino's dough stays on the ceiling; Fenn falls asleep waiting for the shuttle; Mum has one more thing to say.

**Rhythm.** In a five-minute walk there are six or seven of these, with gaps of ten to forty seconds. The two big ones both happen early on your first visit, and after that at most every couple of minutes; sometimes they happen at once. Passing remarks wait for a gap in the conversation.

**Adding one.** An incident is `{ id, size, rest, who, when, play }`. `when` returns 0 for "not now" or a number for how good the moment is; `play` is a scene, written as a list of beats. In development, `game.place.street.inc.start('nap')` plays one, `street.force.pizza = 'drop'` picks a variation, and `street.inc.log` says what has happened.

**Another street.** `Incidents`, `Notice`, `Steer`, `Bonds` and the temperaments know nothing about Perigee Lane. Meridian Towers needs its own list of incidents and nothing else.

## Phase by phase

| Phase | State |
| --- | --- |
| 1. Facial and physical acting (Ham, Plunk, Iris) | Working in the game and in the rehearsal room |
| 2. The overloaded pizza robot | Working: four variations, five ways to join in |
| 3. "I'm coming!" | Working, on its own or during the pizza run |
| 4. Autonomous social life | Part of it works in Meridian Towers: nine residents with errands, small talk and no fixed posts. On Perigee Lane the neighbours have temperaments, friendships and small memories, but still follow their rounds between incidents. Plans made between friends are still to come |
| 5. Environmental event system | Working on Perigee Lane with thirteen incidents. Meridian Towers has none yet |
| 6. Optional language intelligence | Not started; nothing in the game needs a language model |

## Limits known today

- On Perigee Lane, neighbours still follow fixed rounds or stand at posts when nothing is happening to them; only Early decides for himself where to go. In Meridian Towers they choose errands, but have no incidents or friendships yet.
- What people remember is small: that you raced, helped, or saw something. Few lines depend on it so far.
- Pip, Sprout, Crumb and the doughs keep the older, simpler movement. Everybody else has their own body language.
- An incident belongs to one place and a fixed cast.
- When both arms go right up, Plunk's armpits show stretched ink lines, and Ham's hands can brush his eyes in the widest waves.
- In Meridian Towers it is always about eleven at night. Only flat 802 can be walked into; the other doors answer the bell, and residents come and go through 801 and 803.
- Speed has only been measured in a software renderer. It has never been timed on a real phone or graphics card, and nobody has listened to the new sounds on real speakers.
