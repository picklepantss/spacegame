# Cartoon aliveness

The direction for the phase after Meridian Towers, as given. It builds on [LIVING_WORLD.md](LIVING_WORLD.md); what exists today is described in part two of that file.

---

I want our next major development phase to focus on CARTOON ALIVENESS, EXPRESSIVENESS AND EVERYDAY LIFE.

I'm really happy with the direction of the game, especially Meridian Towers, the architecture, the interiors, the characters and the humor. Please preserve everything good we've established.

Before expanding into more neighborhoods, I want us to explore how alive we can make the existing world.

Read our existing design documents, inspect the current acting and resident simulation systems, and build upon them. You have creative freedom to improve these ideas and determine the best technical implementation.

## THE CREATIVE VISION

Imagine being transported inside an early-2000s animated space sitcom. You can freely walk around, visit your friends, explore buildings and participate in the lives of the characters.

The world has its own comedic timing, personalities, relationships and everyday problems. Things happen even when the player isn't responsible for them.

I want that feeling of watching a beautifully animated cartoon where even background characters are doing something interesting, except you can actually live inside it.

## 1. FACIAL EXPRESSIVENESS

Push our character acting significantly further.

- Expressive eyelids, pupils, eyebrows and mouths.
- Squinting, suspicious glances, nervous smiles, exaggerated surprise, embarrassment, boredom, annoyance and excitement.
- Asymmetrical expressions.
- Eyes looking toward something before the head turns.
- Characters exchanging knowing looks.
- Emotional transitions during conversations.
- Blinking and subtle facial movements appropriate to personality and emotion.
- Characters visibly thinking before responding.
- Reactions that remain readable at normal gameplay camera distances.

Adapt expressions to each alien's unique anatomy. A one-eyed alien should express emotions differently from a character with widely separated eyes.

Avoid permanent smiles and mechanical expression switching.

## 2. FULL-BODY CARTOON ACTING

Study the principles of traditional cartoon animation and apply them thoughtfully to our 3D characters.

- Anticipation
- Squash and stretch
- Follow-through
- Overshooting
- Secondary motion
- Strong readable poses
- Sudden changes in rhythm
- Comedic pauses
- Exaggerated acceleration and deceleration
- Double takes
- Expressive hand gestures

Characters should lean, stumble, hesitate, fidget, rush, slouch, stretch, scratch their heads and physically react to situations.

Different characters should have distinctive walks, runs, postures and mannerisms.

Even standing still should communicate personality.

## 3. EVERYDAY CARTOON INCIDENTS

This is particularly important to me.

Imagine the player casually walking through their neighborhood.

A flying pizza delivery robot comes speeding around a corner, carrying a ridiculously tall stack of pizza boxes. The boxes wobble dangerously. One starts sliding off, the robot panics, overcorrects and barely catches it.

Meanwhile, the player's friend sticks their head out of an upstairs window and shouts "I'M COMING!", disappears inside, runs downstairs, bursts through the front door and tries to put on their shoes while hopping down the street.

A neighbor briefly looks up from what they're doing, reacts to the chaos and returns to their own business.

The player is free to keep walking throughout this entire sequence.

THIS is the kind of aliveness I'm talking about.

Other possibilities:

- A parent calling their child home from a window.
- Two friends laughing so hard one nearly falls over.
- A resident struggling with an automatic door that keeps closing.
- A delivery robot repeatedly checking the wrong address.
- A teenager trying to act cool after embarrassing themselves.
- Someone carrying too many groceries while their alien pet escapes.
- A maintenance worker getting increasingly frustrated with a machine.
- Children inventing strange games on the pavement.
- A resident chasing their floating laundry.
- Someone sprinting to catch the transport tube.
- Friends spotting each other across the street and waving.
- A character secretly taking food from someone else's plate.
- Someone falling asleep on public transport and missing their stop.

Invent your own incidents too. Surprise me.

## 4. MAKE CHARACTERS AWARE OF EACH OTHER

Develop a shared system that allows characters to notice and react to nearby events.

Events could attract attention depending on distance, visibility, personality, importance and what the character is already doing.

For example, if something crashes nearby:

- One character jumps.
- Another turns their head curiously.
- A teenager laughs.
- Someone carrying a drink nearly spills it.
- A tired resident barely acknowledges it.

Characters should respond differently according to who they are.

Allow reactions to spread naturally between characters when appropriate.

## 5. PERSONALITIES AND RELATIONSHIPS

Give important residents recognizable behavioral identities.

Consider traits such as:

- Energetic
- Anxious
- Mischievous
- Dramatic
- Sleepy
- Curious
- Grumpy
- Overconfident
- Shy
- Easily distracted

These should influence animation, decisions, conversations, reactions and everyday behavior.

Build foundations for persistent relationships and lightweight memories of previous interactions.

Friends should recognize each other, have familiar routines, inside jokes, preferences and occasional disagreements.

Explore how these systems can eventually support local AI, but prioritize reliable authored behavior and expressive animation first. Do not introduce a heavy AI dependency at this stage.

## 6. THE WORLD ITSELF SHOULD FEEL ALIVE

Introduce subtle environmental activity where appropriate.

- Spaceships occasionally crossing the dark space sky outside the sphere.
- Distant transport pods traveling through glass tubes.
- Residents visible through selected windows.
- Apartment lights changing.
- Doors opening as residents come and go.
- Quirky futuristic household technology performing everyday tasks.
- Small maintenance robots.
- Animated shop equipment and machinery.
- Alien plants responding subtly to their surroundings.

Preserve our dark outer-space atmosphere, neutral gray futuristic architecture, warm interior lighting and colorful cartoon aesthetic.

## 7. COMEDIC TIMING AND RESTRAINT

This is extremely important.

We don't want a chaotic theme park where something ridiculous happens every three seconds.

There should be peaceful stretches, ordinary routines, subtle observations, occasional funny incidents and rarer elaborate sequences.

Use appropriate cooldowns, variations, contextual triggers and scheduling to prevent repetition.

Some incidents should be easy to miss. Discovering them should feel special.

Characters should have believable reasons for what they're doing.

## 8. PLAYER PARTICIPATION

Whenever appropriate, allow the player to participate naturally.

They could catch a falling pizza box, help someone carry something, join a conversation, investigate a strange noise, race a friend or simply ignore everything.

Avoid turning every interaction into a formal mission with markers and rewards.

Sometimes the reward is a funny reaction, a small discovery or a memorable moment with a friend.

## 9. TECHNICAL APPROACH

Build reusable systems rather than implementing every incident as an isolated hardcoded animation.

Consider:

- Modular animation and facial acting.
- Layered behaviors and gestures.
- Contextual reactions.
- Multi-character scene coordination.
- Interruptible routines.
- Shared attention and awareness.
- Object handling and prop attachment.
- Personality-driven behavior.
- Persistent lightweight world state.
- Distance-based simulation and animation quality.
- Mobile performance and memory limits.

Maintain player freedom throughout ambient scenes. Avoid unnecessary camera takeovers or freezing the player.

Ensure characters and props respect collisions, architecture, doors, furniture and each other.

Use your own judgment about the best architecture after examining the existing code.

## 10. FIRST IMPLEMENTATION TARGET

Start with a polished demonstration in Perigee Lane, the diner and the surrounding residential area.

Make five minutes of simply walking around the neighborhood genuinely entertaining, even without pursuing a mission.

Prioritize depth and quality over the number of incidents.

I would especially love to see the pizza delivery robot sequence and the friend rushing out of their house, alongside smaller everyday behaviors and spontaneous reactions.

Develop the underlying systems so they can subsequently be used throughout Meridian Towers and future neighborhoods.

Please inspect the results visually and in motion. Test the game from the normal player's perspective, including mobile performance where possible. Examine facial expressions from several angles and at gameplay distance. Look for robotic movement, repetition, clipping, awkward transitions and unnatural timing. Iterate on what doesn't look convincing.

Preserve existing functionality and avoid unnecessary regressions.

## THE ULTIMATE GOAL

I want players to feel nostalgic for a childhood they never actually had, living in a neighborhood in outer space, surrounded by peculiar friends and familiar faces.

A place where ordinary everyday life is already an adventure.

Take inspiration from the warmth, imagination, visual comedy, expressiveness and character-driven storytelling of early-2000s space cartoons, combined with the charm of PS2-era 3D games and the additional polish modern technology allows.

We have the opportunity to create something that those older games were technically unable to fully achieve.

Be ambitious, be imaginative, and please bring your own creative ideas to this. I trust your judgment.
