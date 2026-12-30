import type { ContentSection } from '@/app/_components/ContentSections'
import type { Faq } from '@/app/_components/FaqList'
import { LADDERS, SNAKES } from '@/app/data/boardData'

export interface InfoPage {
  slug: string
  /** The heading on the page */
  title: string
  /** The title in search results: about 60 characters */
  metaTitle: string
  category: 'guides' | 'legal' | 'technical' | 'support'
  /** The meta description, also shown under the heading: about 155 characters */
  description: string
  /** Date of the last real change, for the sitemap */
  updated: string
  sections: ContentSection[]
  faqs?: Faq[]
}

export const infoPages: Record<string, InfoPage> = {
  'how-to-play': {
    slug: 'how-to-play',
    title: 'How to Play Snake and Ladder: Rules and Board',
    metaTitle: 'Snake and Ladder Rules: How to Play, Set Up & Win',
    category: 'guides',
    description:
      'Learn the rules of Snake and Ladder in two minutes: how to start, how snakes and ladders work, what an exact roll means, and how to win.',
    updated: '2026-12-28',
    sections: [
      {
        heading: 'The rules in short',
        paragraphs: [],
        listItems: [
          'Two to four players take turns to roll one dice.',
          'A 6 gives you another roll.',
          'Move your token forward by the number you roll.',
          'Land on the bottom of a ladder and you climb to the top.',
          'Land on the head of a snake and you slide to its tail.',
          'The first player to land exactly on 100 wins.',
        ],
        listType: 'ordered',
        after: ['That’s all you need. You can [start a game now](/) or read on for the details.'],
      },
      {
        heading: 'The board',
        paragraphs: [
          'The board has 100 numbered squares in 10 rows. The numbers start at the bottom left, run to the right, then turn back on the row above, like a road going up a hill. Square 100 is at the top left.',
          'There is no standard layout, so every board puts its snakes and ladders in different places. Ours has 8 snakes and 6 ladders:',
        ],
        table: {
          caption: 'Every snake and ladder on our board.',
          headers: ['Snake: from', 'Down to', 'Ladder: from', 'Up to'],
          rows: SNAKES.map((snake, i) => {
            const ladder = LADDERS[i]
            return [`${snake.head}`, `${snake.tail}`, ladder ? `${ladder.bottom}` : '', ladder ? `${ladder.top}` : '']
          }),
        },
      },
      {
        heading: 'Starting the game',
        paragraphs: [
          'There are two common ways to start, and you can choose either one here:',
        ],
        listItems: [
          '**Quick start:** everyone begins on square 1 and moves from the first roll. This is the default.',
          '**Classic start:** everyone waits off the board. You need a 6 to enter, and it puts you on square 1.',
        ],
        listType: 'unordered',
      },
      {
        heading: 'Snakes and ladders',
        paragraphs: [
          'Only the square you stop on counts. If you pass over a snake’s head or the bottom of a ladder, nothing happens. Landing on a snake’s tail or the top of a ladder does nothing either.',
          'Two tokens can share a square. In this version nobody gets sent back.',
        ],
      },
      {
        heading: 'Winning with an exact roll',
        paragraphs: [
          'You must land exactly on 100. If your roll is too high, your token stays where it is. On 97, for example, you need a 3.',
          'Watch out for the snake on 99. It catches more players than any other, and you can see how often in [the odds for every snake](/blog/ultimate-strategy-guide).',
        ],
      },
      {
        heading: 'Roll a 6, roll again',
        paragraphs: [
          'Every 6 gives you another roll, even the 6 that brings you onto the board and even if you could not move. There is no limit, so three 6s in a row mean a fourth roll.',
        ],
      },
      {
        heading: 'House rules some families use',
        paragraphs: ['These are common around the world, but our game doesn’t use them:'],
        listItems: [
          '**Three 6s in a row.** Your turn ends, or you go back to where you started it.',
          '**Bounce back.** If you roll too high near the end, you move to 100 and count the rest backwards.',
          '**Bumping.** If you land on another player, they go back to the start.',
        ],
        listType: 'unordered',
      },
    ],
    faqs: [
      {
        question: 'Do you need a 6 to start Snake and Ladder?',
        answer: 'Only if you play with the classic start. With Quick start, everyone begins on square 1. Families play it both ways.',
      },
      {
        question: 'Do you get another turn when you roll a 6?',
        answer: 'Yes. Every 6 gives you another roll in our game. Some families play without this rule, so agree on it before you start a board game at home.',
      },
      {
        question: 'Is it Snake and Ladder or Snakes and Ladders?',
        answer: 'Both are the same game. Snake and Ladder is common in India, Snakes and Ladders in Britain, and Chutes and Ladders is the American version.',
      },
      {
        question: 'How long does a game take?',
        answer: 'A two-player game lasts about 34 rounds on average on our board. Games vary a lot, because one snake can undo a whole climb.',
      },
    ],
  },
  'multiplayer-guide': {
    slug: 'multiplayer-guide',
    title: 'How to Play Snake and Ladder Online with Friends',
    metaTitle: 'How to Play Snake and Ladder Online with Friends (Free)',
    category: 'guides',
    description:
      'Create a private room, send the link on WhatsApp and play Snake and Ladder online with 2 to 4 friends. No download and no account. Here is each step.',
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Create a room',
        paragraphs: [],
        listItems: [
          'On the [home page](/), tap **Play online with friends** and choose **Create a room**.',
          'Type a nickname and choose 2, 3 or 4 players.',
          'Choose who can join. **Friends only** needs your link or code. **Anyone** also shows your room to other players.',
          'In the waiting room, tap **WhatsApp** or **Copy link** and send it to your friends.',
        ],
        listType: 'ordered',
        after: ['The game starts by itself when the last player joins.'],
      },
      {
        heading: 'Join a friend’s room',
        paragraphs: [
          'Tap the link your friend sent, type a nickname, and tap **Join game**.',
          'If you have a code instead, tap **Play online with friends**, choose **Join a room**, and type the code. The same screen lists open rooms that anyone can join.',
        ],
      },
      {
        heading: 'Play with someone new',
        paragraphs: [
          'Tap **Play online with friends**, choose **Join a room**, and join any room in the list of open rooms. If nobody is waiting, tap **vs Computer** to play a bot straight away. Bots always have “(bot)” after their name, so you know who you are playing.',
        ],
      },
      {
        heading: 'During the game',
        paragraphs: [],
        listItems: [
          'Each player has 60 seconds to roll. After that the turn passes on.',
          'A 6 gives you another roll.',
          'The fastest winners of the day appear on the [leaderboard](/leaderboard).',
          'You can send five emoji reactions. There is no text chat, so children never see messages from strangers. They can still see other players’ nicknames.',
          'When someone wins, everyone can ask for a rematch. The room keeps score between games.',
        ],
        listType: 'unordered',
      },
      {
        heading: 'If something goes wrong',
        paragraphs: [],
        listItems: [
          '**You refreshed or lost your connection.** Open the page again on the same device to go back to your place.',
          '**A friend dropped out.** Their turns are skipped, and they can come back while the room is open.',
          '**The room has closed.** Rooms close after five minutes with nobody in them. Create a new one.',
          '**The code doesn’t work.** Ask your friend to send the link instead. It avoids typing mistakes.',
        ],
        listType: 'unordered',
      },
      {
        heading: 'Are the dice fair?',
        paragraphs: [
          'Yes. In online rooms our server rolls for everyone, so no player can choose their number or take your turn. Read [how the online dice work](/blog/how-dice-math-works).',
        ],
      },
    ],
  },
  'faq': {
    slug: 'faq',
    title: 'Snake and Ladder: Questions and Answers',
    metaTitle: 'Snake & Ladder Online FAQ: Rooms, Rules, Bots & Devices',
    category: 'support',
    description:
      'Quick answers about playing Snake and Ladder online: joining rooms, playing a bot, starting with a 6, supported phones, and what to do if a game stops.',
    updated: '2026-12-28',
    sections: [
      { paragraphs: ['Can’t find your answer? [Contact us](/contact).'] },
    ],
    faqs: [
      {
        question: 'Is Snake & Ladder Online free?',
        answer: 'Yes. There is nothing to buy and no account to create. The site may show adverts.',
      },
      {
        question: 'Do I need to download an app?',
        answer: 'No. The game runs in your browser on a phone, tablet or computer.',
      },
      {
        question: 'Can I play Snake and Ladder with friends in another place?',
        answer: 'Yes. Create a room and send them the link. See [how to play online with friends](/multiplayer-guide).',
      },
      {
        question: 'Can two players use the same phone?',
        answer: 'Yes. Choose [This device](/play/offline) and pass the phone after each turn. Up to four people can play.',
      },
      {
        question: 'Can I play against the computer?',
        answer: 'Yes. Tap **vs Computer** and you play a bot, which always has “(bot)” after its name.',
      },
      {
        question: 'How many people can play?',
        answer: 'Up to four, online or on one device.',
      },
      {
        question: 'My friend can’t join my room. What should we check?',
        answer: 'Send the invite link instead of the code. If it still fails, the room may be full or closed. Rooms close after five minutes with nobody in them.',
      },
      {
        question: 'Why won’t my token move at the start?',
        answer: 'Your game uses the classic start, so you need a 6 to enter the board. Turn on Quick start next time to begin on square 1.',
      },
      {
        question: 'Why didn’t I move near 100?',
        answer: 'You need an exact roll to land on 100. If your number is too high, you stay where you are. See [the full rules](/how-to-play).',
      },
      {
        question: 'Do I need the internet to play on one device?',
        answer: 'You need it to open the game. After the board has loaded, a game on one device runs on that device.',
      },
    ],
  },
  'about': {
    slug: 'about',
    title: 'About Snake & Ladder Online',
    metaTitle: 'About Snake & Ladder Online: Free Browser Board Game',
    category: 'guides',
    description:
      'Snake & Ladder Online is a free browser version of the classic board game. Open it and play with friends or a bot: no login and no download.',
    updated: '2026-12-30',
    sections: [
      {
        heading: 'Why we made it',
        paragraphs: [
          'We built this game so that people can play Snake and Ladder quickly. It opens in a browser and starts in seconds, with no app to install and no account to create.',
          'That is still the rule for everything we add: if it gets between you and the first roll, we leave it out.',
        ],
      },
      {
        heading: 'What you can do here',
        paragraphs: [],
        listItems: [
          '[Play online with friends](/play/online) in a private room for 2 to 4 players.',
          '[Share one device](/play/offline), or play against the computer.',
          'Meet someone new in an open [online room](/play/online).',
          '[Print a board](/printable-snake-and-ladder-board), or design your own.',
          'Turn on Quick start, or play the classic way and roll a 6 to begin.',
        ],
        listType: 'unordered',
      },
      {
        heading: 'How we check our guides',
        paragraphs: [
          'The figures in the [odds guide](/blog/ultimate-strategy-guide) are calculated from the board you play on. When a guide repeats a claim from elsewhere, it links to the source or says that it isn’t proven. If you find a mistake, please [tell us](/contact).',
        ],
      },
    ],
  },
  'privacy': {
    slug: 'privacy',
    title: 'Privacy and Cookies',
    metaTitle: 'Privacy & Cookies Policy | Snake & Ladder Online',
    category: 'legal',
    description:
      'What Snake & Ladder Online stores when you play, which cookies Google Analytics and AdSense may use, and how to change your choices.',
    updated: '2026-12-31',
    sections: [
      {
        heading: 'No account needed',
        paragraphs: [
          'You can play without giving us your name, email address or password. Nicknames are optional, so please don’t use your full name.',
        ],
      },
      {
        heading: 'What we store when you play online',
        paragraphs: [
          'Our server keeps your nickname, your position and a random player ID in memory while your room is open. It removes them when the room closes, which happens after five minutes with nobody connected. Other players in your room can see your nickname.',
        ],
      },
      {
        heading: 'The leaderboard',
        paragraphs: [
          'When you win an online game, we save your nickname, your number of turns, the number of players, the time, and a random ID from your browser. The ID gives you one place on the [leaderboard](/leaderboard) and is never shown to anyone.',
          'Your nickname and turns can appear there in public. We delete each month’s daily results on the 6th of the next month. The final top 20 of the month stay as a record. To remove your name, [contact us](/contact).',
        ],
      },
      {
        heading: 'The daily challenge',
        paragraphs: [
          'When you play the [daily challenge](/play/daily), we save your guess, your streak and a scrambled copy of a secret key from your browser. There is no name in it. Guesses are deleted on the 6th of the next month, and your streak after about 400 days without playing.',
        ],
      },
      {
        heading: 'Feedback you send us',
        paragraphs: [
          'If you send feedback after a game, we save your message, the type of game you played and the time. We don’t save your nickname or an ID with it, so please don’t write personal details in the message. Only we read it, and we use it to improve the game.',
          'We don’t delete feedback automatically. To have a message removed, [contact us](/contact) and tell us what you wrote and when.',
        ],
      },
      {
        heading: 'What your browser stores',
        paragraphs: ['Your browser’s local storage keeps:'],
        listItems: [
          'your sound setting, board theme and cookie choices',
          'your current game, so that you can refresh the page',
          'your room code, player ID and a private key that proves the seat is yours',
          'your wins and streaks',
          'a random ID for the leaderboard',
          'the secret key and streak of your daily challenge',
          'the first and last day you played, and on how many days',
        ],
        listType: 'unordered',
        after: ['You can remove all of this by clearing the site data in your browser.'],
      },
      {
        heading: 'Analytics',
        paragraphs: [
          'We count how many games are started, finished and shared, how many people play each day, and how many come back. We keep only daily totals, without names, IP addresses or IDs. To count returning players, your browser remembers the days listed above. If you reject analytics cookies, it doesn’t, and only the games themselves are counted.',
          'We use Google Analytics to see which pages and game modes people use. It loads only if you allow analytics cookies.',
        ],
      },
      {
        heading: 'Advertising',
        paragraphs: [
          'We use Google AdSense. Google and other companies may place and read cookies in your browser, or use web beacons and your IP address, to show ads on this site and measure them. They personalise ads only if you allow it. Read [how Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites), or change your [Google ad settings](https://adssettings.google.com).',
        ],
      },
      {
        heading: 'Your choices',
        paragraphs: [
          'You can accept, reject or choose cookies when you first visit. To change your mind, tap **Cookie settings** at the bottom of this page. For any question about your data, [contact us](/contact).',
        ],
      },
    ],
  },
  'terms': {
    slug: 'terms',
    title: 'Terms of Service & Disclaimer',
    metaTitle: 'Terms of Service | Snake & Ladder Online',
    category: 'legal',
    description: 'The rules for using Snake & Ladder Online, including nicknames, service limits and our disclaimer.',
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Acceptance of Service Terms',
        paragraphs: [
          'By accessing, hosting, or playing matches on Snake & Ladder Online, you agree to comply with these terms. If you do not agree to these rules, please discontinue use of the platform.',
        ],
      },
      {
        heading: 'Nicknames and behaviour',
        paragraphs: [
          'You agree to use our lobby services in a respectful, family-friendly manner. Custom player nicknames must not contain offensive, defamatory, or abusive terminology. Lobbies violating these rules are subject to termination by the system administration without prior notice.',
        ],
      },
      {
        heading: 'Liability Limitation Disclaimer',
        paragraphs: [
          'Snake & Ladder Online is provided on an "as is" and "as available" basis. While we strive to maintain high server uptime and accurate dice logic, we make no warranties regarding uninterrupted connectivity or the total absence of network latency during online play. We are not responsible for any session data loss resulting from browser refreshes or server updates.',
        ],
      },
      {
        heading: 'Recreational Use Only',
        paragraphs: [
          'All game boards, dice mechanics, and calculations on this site are intended solely for free, family-friendly entertainment. This platform does not support, integrate, or promote real-money wagering, betting structures, or virtual currency microtransactions.',
        ],
      },
    ],
  },
  'contact': {
    slug: 'contact',
    title: 'Contact and Feedback',
    metaTitle: 'Contact Us | Snake & Ladder Online',
    category: 'support',
    description: 'Report a problem, ask a question or suggest an idea for Snake & Ladder Online.',
    updated: '2026-12-28',
    sections: [
      {
        paragraphs: [
          'Found a bug or have an idea? Email us at [vijaysingh.handler@gmail.com](mailto:vijaysingh.handler@gmail.com). If you are reporting a problem, tell us your device, your browser and what you did just before it happened.',
          'You may find a faster answer in the [questions and answers](/faq).',
        ],
      },
      {
        heading: 'What to include',
        paragraphs: [],
        listItems: [
          '**A problem in a game:** say whether you were online, on one device or against a bot. A screenshot helps a lot.',
          '**A mistake in an article:** send the page link and, if you can, a source for the correct fact.',
          '**An idea:** tell us who you play with and what would make your games better.',
          '**A privacy question:** say what you would like to know or have removed. Please don’t send passwords or ID documents.',
        ],
        listType: 'unordered',
      },
    ],
  },
  'compatibility': {
    slug: 'compatibility',
    title: 'Supported Devices and Browsers',
    metaTitle: 'Supported Phones, Tablets & Browsers | Snake & Ladder Online',
    category: 'technical',
    description:
      'Snake & Ladder Online runs in Chrome, Safari, Firefox, Edge and Opera on Android, iPhone, iPad, Windows and Mac. See what you need to play.',
    updated: '2026-12-28',
    sections: [
      {
        heading: 'Browsers and devices',
        paragraphs: [
          'The game runs in current versions of Chrome, Safari, Firefox, Edge and Opera. That covers Android phones, iPhones, iPads, Windows, Mac, Linux and Chromebooks. There is nothing to install.',
          'The board changes size to fit your screen, so you can play upright or sideways.',
        ],
      },
      {
        heading: 'Connection',
        paragraphs: [
          'Online rooms need a steady internet connection, but use very little data once the page has loaded. A game on one device, or against a bot, runs on your own device after it loads.',
          'Some schools and offices block game sites. If the page doesn’t open there, ask the person who runs the network.',
        ],
      },
      {
        heading: 'If the game looks wrong',
        paragraphs: [],
        listItems: [
          'Refresh the page. Your game is saved.',
          'Update your browser to the latest version.',
          'No sound? Check the speaker button on the board, then your phone’s silent mode.',
          'Still stuck? [Tell us](/contact) your device and browser.',
        ],
        listType: 'unordered',
      },
    ],
  },
  'changelog': {
    slug: 'changelog',
    title: 'What’s New in Snake & Ladder Online',
    metaTitle: 'What’s New | Snake & Ladder Online',
    category: 'technical',
    description: 'New features and fixes in Snake & Ladder Online, newest first.',
    updated: '2026-12-28',
    sections: [
      {
        heading: 'December 2026',
        paragraphs: [],
        listItems: [
          'A [daily challenge](/play/daily) with streaks.',
          'A button to challenge a friend after every game.',
          'A big screen layout with team names for [classrooms](/classroom).',
          'A page about [Saanp Seedhi in Hindi](/saanp-seedhi).',
          'A daily and a monthly [leaderboard](/leaderboard) for online games.',
          'A 6 now gives you another roll, in every kind of game.',
          'One tap to play the computer, or to switch between online and one-device games.',
          'Rematches with a running score.',
          'Five emoji reactions.',
          'Invite links you can send on WhatsApp.',
          'Quick start, so nobody has to wait for a 6.',
          'Turns pass on when a player leaves or stops rolling.',
          'A printable board maker, and a simulator in the odds guide.',
        ],
        listType: 'unordered',
      },
      {
        heading: 'July 2026',
        paragraphs: [],
        listItems: [
          'First release, with online rooms and games on one device.',
          'Open rooms that anyone can join.',
          'A panel that shows which snakes and ladders are in reach.',
        ],
        listType: 'unordered',
      },
    ],
  },
}
