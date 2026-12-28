import type { BlogPost } from '../blogRegistry'

export const post: BlogPost = {
  slug: 'how-dice-math-works',
  title: 'Are Online Dice Fair? How Rolls Work in Our Snake and Ladder Game',
  metaTitle: 'Are Online Dice Fair? How Our Snake & Ladder Rolls Work',
  metaDescription:
    'Who rolls the dice in an online game, and can a player cheat? See how our server rolls for everyone, what stops tampering, and why streaks are normal.',
  excerpt:
    'In an online room our server rolls the dice, not your browser. Here is how that stops cheating, and why three 6s in a row doesn’t mean the game is rigged.',
  publishDate: '2026-03-22',
  updatedDate: '2026-12-28',
  category: 'How it works',
  readingTime: '4 min read',
  sections: [
    {
      paragraphs: [
        'When your friend rolls a third 6 in a row, it is fair to ask who is really rolling. This is how the dice work in our game, including the one place where we help you on purpose.',
      ],
    },
    {
      heading: 'In online rooms, the server rolls',
      paragraphs: [
        'If your browser picked the number, anyone who knows a little programming could change it to a 6 every time. So in an [online multiplayer room](/play/online), your browser only asks for a roll. Our server does the rest:',
      ],
      listItems: [
        'It checks that the request really comes from you, using a secret key your browser received when you joined.',
        'It checks that it is your turn.',
        'It picks a number from 1 to 6, each with the same chance.',
        'It moves your token, including any snake or ladder, and saves the result.',
        'Every player’s screen then asks for the latest state about once a second and shows the same roll.',
      ],
      listType: 'ordered',
      after: ['A changed browser can show its owner something false, but it cannot change the real game or what the other players see.'],
    },
    {
      heading: 'On one device, your browser rolls',
      paragraphs: [
        'When you [share one screen or play a bot](/play/offline), no server is involved. Your browser picks the number, and each side of the dice has the same chance. The bot uses the same dice as you.',
        'There is one exception. If you turn Quick start off, everyone waits for a 6 to enter the board. On a shared device we raise the chance of that first 6 to 1 in 3, because waiting is dull. Once you are on the board, the dice are even again. Online rooms always use 1 in 6.',
      ],
    },
    {
      heading: 'Why fair dice look unfair',
      paragraphs: [
        'People expect random numbers to be evenly mixed. They are not. Real randomness comes in clumps, and a normal game has enough rolls for surprising things to happen.',
      ],
      table: {
        caption: 'How often some “rigged” moments happen with a fair dice.',
        headers: ['What happens', 'Chance'],
        rows: [
          ['Your next two rolls are both 6', '1 in 36'],
          ['Your next three rolls are all 6', '1 in 216'],
          ['No 6 in your next 10 rolls', 'About 1 in 6'],
          ['No 6 in your next 20 rolls', 'About 1 in 38'],
        ],
      },
      after: [
        'With around 34 rounds in a two-player game, and an extra roll after every 6, somebody often sees a streak. The dice also have no memory. After ten rolls without a 6, the chance on the next roll is still 1 in 6.',
        'For what the dice mean for your chances of winning, see [the odds for every snake and ladder](/blog/ultimate-strategy-guide).',
      ],
    },
  ],
  faqs: [
    {
      question: 'Can another player cheat in an online room?',
      answer: 'They cannot choose their roll, move their token, or roll on your turn. The server decides all three.',
    },
    {
      question: 'Does the bot get better dice?',
      answer: 'No. The bot rolls the same dice as you, and each number has the same chance.',
    },
    {
      question: 'What happens if a player stops rolling?',
      answer: 'In an online room, a turn passes to the next player after 60 seconds, or sooner if the player has lost their connection. The game never waits for ever.',
    },
  ],
  related: ['ultimate-strategy-guide', 'rise-of-online-board-gaming'],
}
