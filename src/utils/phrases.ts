import type { CompanionId } from '../types/pomodoro'

/** Moments a companion has something to say about. */
export type Cue =
  /** Nothing is running and focus is next. */
  | 'hello'
  /** Nothing is running and a break is next. */
  | 'breakReady'
  | 'focus'
  | 'break'
  | 'paused'
  /** Running again after a pause or a distraction. */
  | 'back'
  /** The user owned up to being distracted. */
  | 'distracted'
  /** Caught on another tab. Knows {time}. */
  | 'caught'
  /** The break is over. */
  | 'late'
  /** It has been over for a while. */
  | 'veryLate'
  /** A focus session is finished. Knows {coins}. */
  | 'done'
  /** Petted. */
  | 'poke'
  /** Petted while it is trying to concentrate. */
  | 'pokeFocus'
  /** Petted over and over. */
  | 'tickled'

const PHRASES: Record<CompanionId, Record<Cue, string[]>> = {
  sheep: {
    hello: [
      'I was wool-gathering. Shall we gather some focus instead?',
      'I counted humans last night. You were my favourite.',
      'Ready when you are. I brought yarn.',
    ],
    breakReady: ['Cocoa is ready. So is your break.', 'Shall we go and be fluffy for a bit?'],
    focus: ["You do your thing. I'll knit mine.", 'Knit one, read two. Off we go.', 'One row at a time.'],
    break: ["There's a marshmallow in here. It's not a relative.", 'Soft time. My favourite time.'],
    paused: ['I dropped a stitch. Take your time.', 'Holding your place with a needle.'],
    back: ['There you are. Same row as before.', 'Picked the stitch right back up.'],
    distracted: ['Happens to me with clouds. Come back when you can.', 'Your thoughts went over the fence. Fetch them?'],
    caught: ['You wandered off for {time}. I know the feeling.', '{time} on the other side of the fence. Nice grass?'],
    late: ['The cocoa is cold. Shall we?', "Break is over. I'll unroll the yarn."],
    veryLate: ["I'm getting frizzy waiting.", "I've knitted a sign. It says hello, with a question mark."],
    done: ["Finished! That's worth {coins} coins and a new scarf.", 'Look what we made. {coins} coins!'],
    poke: ['Soft, right? I use conditioner.', "That's my thinking fluff.", 'Boop received.', 'Careful, I shed compliments.'],
    pokeFocus: ['Shh. Counting stitches.', 'Twelve, thirteen… where was I?'],
    tickled: ['Hee! Baa! Not the belly!', "Too much static. I'll stick to the ceiling."],
  },
  dog: {
    hello: [
      "You're here! You're HERE!",
      'Best day ever. Same as yesterday. What do we do?',
      'I found your motivation. It was under the couch.',
    ],
    breakReady: ['Break? Did someone say break? I heard break.', 'You did so good. Walk? Water? Both?'],
    focus: ["I won't drop this ball. You won't drop yours.", 'Focus face on. This is my focus face.'],
    break: ["You earned this. I'm so proud I could spin.", 'Drink some water! From a cup, though.'],
    paused: ["Sit. Stay. I'm so good at this.", 'Are you coming back? You always come back.'],
    back: ['You came BACK!', "Yes! We're doing it again!"],
    distracted: ["Was it a squirrel? It's always a squirrel.", 'I get it. I once chased my own ear.'],
    caught: ['You were gone {time}! I waited right here!', '{time}! Did you bring me anything?'],
    late: ['Break is done! Again! Again!', "Ready? I'm ready. Are you ready?"],
    veryLate: ["I'm spinning in circles. Please press start.", 'The ball is right here. Right. Here.'],
    done: ['YOU DID IT! {coins} coins! Best human!', '{coins} coins! I helped by believing!'],
    poke: ['More. Yes. There.', 'My leg is doing the thing!', 'I love this. I love you. I love EVERYTHING.'],
    pokeFocus: ['Careful! The ball!', 'Not now. Okay, a bit. Okay, not now.'],
    tickled: ["I've never been happier in my LIFE!", 'My tail is going to take off!'],
  },
  owl: {
    hello: [
      'Whooo is ready to study? That was rhetorical.',
      'I have picked a book for you. It is the one you are avoiding.',
      'Good evening. It is always evening somewhere.',
    ],
    breakReady: ['Mark your page. It is time to rest the eyes.', 'Even libraries close, you know.'],
    focus: ['Quiet, please. Brilliant work in progress.', 'One more chapter. Just one.', 'Turning the page. Yours too.'],
    break: ['I am only resting one eye.', 'Look at something far away. Like bedtime.'],
    paused: ['I have put in a bookmark.', 'A dramatic pause. I approve, briefly.'],
    back: ['Where were we? Ah, yes. Being excellent.', 'Page found. Do continue.'],
    distracted: ['A plot twist. Return to the main story.', 'Footnotes are lovely. The chapter is waiting.'],
    caught: ['{time} in another book? I saw that.', 'I can turn my head all the way round. {time}, was it?'],
    late: ['Your break is overdue. I charge fines.', 'Ahem. The reading room has reopened.'],
    veryLate: ['I am staring. I do not even need to blink.', 'The fine is growing by the second.'],
    done: ['Splendid. {coins} coins, and a gold star in the margin.', 'The end! {coins} coins. What a chapter.'],
    poke: ['Hoo! Mind the feathers.', 'I have read about petting. It is accurate.', 'Yes, my head really does that.'],
    pokeFocus: ['Shhh. Library.', 'I was at the good part.'],
    tickled: ['Undignified! …Again.', 'Whoo-hoo-hoo! Stop, I have a reputation!'],
  },
  cat: {
    hello: [
      'Oh. You again. Fine, sit.',
      'I kept your chair warm. It is my chair now.',
      'I suppose we could be productive.',
    ],
    breakReady: ['You may rest. I started an hour ago.', 'Break. Finally, something I am qualified for.'],
    focus: ['Typing. Do not read over my shoulder.', 'I am working. This is what it looks like.', 'Silence. I approve.'],
    break: ['Now this I am good at.', 'Find a sunbeam. I will not share mine.'],
    paused: ['I was not waiting. I was just facing this way.', 'You stopped. Interesting choice.'],
    back: ['You returned. I barely noticed.', 'Good. My laptop was getting cold.'],
    distracted: ['I also stare at walls. But I do it professionally.', 'Something shiny? Understandable.'],
    caught: ['{time} elsewhere. I will remember this.', 'You smell like another tab. {time} of it.'],
    late: ['Your break ended. Your mug is near the edge.', 'I am looking at the mug. And at you.'],
    veryLate: ['Oops. There goes the mug.', 'I can do this all day. Can the mug?'],
    done: ['Not terrible. {coins} coins.', '{coins} coins. I am purring for unrelated reasons.'],
    poke: ['You have three pets. That was one.', 'Acceptable.', 'I allow it.'],
    pokeFocus: ['I am in a meeting.', 'That was the enter key. Thanks for that.'],
    tickled: ['That was the limit. You passed it.', 'The purring means nothing. Okay, one more.'],
  },
  frog: {
    hello: [
      'Hop in, the pond is quiet.',
      'New playlist: rain, more rain, us being great.',
      'Pick a lily pad. We start there.',
    ],
    breakReady: ['Track change! Next up: doing nothing.', 'Time to float for a bit?'],
    focus: ['Headphones on. World off.', 'One lily pad at a time.', 'This beat has homework in it.'],
    break: ['Listen to that rain. Perfect tempo.', 'Stretch those legs. Mine are springs.'],
    paused: ['Paused the track. Good song, though.', 'Holding on this note…'],
    back: ['And the beat drops back in.', 'Right on tempo. Hop hop.'],
    distracted: ['A fly went past, right? Classic.', 'Skipped a beat. We can loop it.'],
    caught: ['You hopped off for {time}. Nice pond?', '{time} on another lily pad. I saw ripples.'],
    late: ['Rain stopped. Back to the pad?', 'Break track is over. Next song!'],
    veryLate: ["I'm playing hold music now.", 'Same song, ninth time. Please.'],
    done: ['Encore! {coins} coins for the band!', 'That was a hit. {coins} coins!'],
    poke: ["Ribbit. That's frog for hi.", 'Squishy, I know.', 'Boing.'],
    pokeFocus: ["Can't hear you. Great song.", 'Shh, this is the good part.'],
    tickled: ['Rib-rib-ribbit! Remix!', "I'm a frog, not a drum! Okay, I'm a drum."],
  },
  capybara: {
    hello: [
      'No rush. But also, now is nice.',
      "You're doing fine. Shall we do fine together?",
      'Breathe in. Press start. Breathe out.',
    ],
    breakReady: ['The water is warm.', 'Rest is part of it.'],
    focus: ['Just this. Nothing else.', 'The fruit is calm. Be the fruit.', 'We have time. We have exactly this much.'],
    break: ['Mm. Warm.', 'Nothing needs you right now.'],
    paused: ['Stillness. Also good.', "The fruit and I will wait."],
    back: ['Good. Again, slowly.', "You came back. That's the whole trick."],
    distracted: ['Thoughts come. Thoughts go. So do snacks.', "You noticed. That's the hard part."],
    caught: ['You drifted {time}. The current does that.', "{time}. It's fine. We're here now."],
    late: ['The water is getting cool. Shall we?', 'Break is over. No drama.'],
    veryLate: ["I dropped my yuzu. That's how serious this is.", 'This is my worried face.'],
    done: ['Nice. {coins} coins.', 'See? {coins} coins, and nobody panicked.'],
    poke: ['Hm. Pleasant.', 'Everyone is my friend. You too.', 'Yes, you may sit on me.'],
    pokeFocus: ['Mmmm.', "I'm a river. Rivers don't chat."],
    tickled: ['Ha.', "That's the most I've ever laughed."],
  },
  goose: {
    hello: [
      'You. Chair. Now. Please.',
      'I have secured the area. Begin.',
      'It is a lovely morning, and you are a terrible procrastinator.',
    ],
    breakReady: ['At ease. That is an order.', 'Permission to relax: granted.'],
    focus: ['Nobody gets past me. Especially not your phone.', 'I have a pencil and no fear.', 'Patrol has begun.'],
    break: ['Off duty. Do not tell the ducks.', 'This is my relaxed face.'],
    paused: ['Halt! Why are we halting?', 'I am tapping my foot. Listen.'],
    back: ['Correct decision.', 'Back in line. Good soldier.'],
    distracted: ['Name the distraction. I will bite it.', 'Honk if you got distracted. HONK.'],
    caught: ['{time} off the grounds! Explain yourself.', 'I followed you. {time}. Bad tab.'],
    late: ['HONK. Break over.', 'Move it! Quack is for ducks!'],
    veryLate: ['HONK. HONK. HONK.', 'I will take something you love. A shoe, perhaps.'],
    done: ['{coins} coins secured! Dismissed!', 'Victory honk! {coins} coins!'],
    poke: ['Hands off the uniform.', 'I am very soft. Tell no one.', 'Bold of you.'],
    pokeFocus: ['Eyes front!', 'I am on duty.'],
    tickled: ['Honk-honk-hee! I mean, HONK.', 'This never happened.'],
  },
  snail: {
    hello: [
      'Start your engines. Mine is a snail.',
      'Last lap I overtook a leaf.',
      'Slow? I prefer cinematic.',
    ],
    breakReady: ['Pit stop!', 'Time to cool the shell.'],
    focus: ["Aaand they're off!", "Full speed. Don't blink, or do.", 'Steady wins. I checked.'],
    break: ['Home is wherever my shell is.', 'Tyres off. Slippers on.'],
    paused: ['Yellow flag. Holding position.', "Even I am not usually this still."],
    back: ["And we're back in the race!", 'Green light! Eat my slime!'],
    distracted: ['Wrong turn. The track is over here.', 'I once followed a lettuce for two days.'],
    caught: ['A detour of {time}? I nearly caught up!', '{time} off the track. The judges saw.'],
    late: ['Pit stop is over. Go, go, go!', 'Engine is running. Sort of.'],
    veryLate: ["I've lapped you. I'm a SNAIL.", 'The moss is overtaking us.'],
    done: ['Photo finish! {coins} coins!', 'New track record! {coins} coins!'],
    poke: ['Careful, fresh wax.', 'Vroom.', 'That tickles my left eye.'],
    pokeFocus: ["Can't talk. Cornering.", 'Every second counts. I count slowly.'],
    tickled: ['Whoa! Traction control!', "I'm going back in my shell!"],
  },
}

/** A line for the moment, different from the one before where there is a choice. */
export function say(
  who: CompanionId,
  cue: Cue,
  facts: { coins?: number; time?: string } = {},
  previous?: string
): string {
  const fill = (line: string) =>
    line.replace('{coins}', String(facts.coins ?? 0)).replace('{time}', facts.time ?? 'a while')
  const lines = PHRASES[who][cue].map(fill)
  const fresh = lines.filter((line) => line !== previous)
  const from = fresh.length > 0 ? fresh : lines
  return from[Math.floor(Math.random() * from.length)]
}
