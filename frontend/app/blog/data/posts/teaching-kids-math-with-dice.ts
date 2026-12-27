import type { BlogPost } from '../blogRegistry'

export const post: BlogPost = {
  slug: 'teaching-kids-math-with-dice',
  title: 'Teaching Maths with Snakes and Ladders: What Works at Home and in Class',
  metaTitle: 'Teaching Maths with Snakes and Ladders: Activities by Age',
  metaDescription:
    'Research shows number board games help young children with counting and number sense. See how to play so it works, with simple activities for ages 3 to 10.',
  excerpt:
    'Number board games can improve young children’s maths, but how you play matters. One small change to how children count makes the difference.',
  publishDate: '2026-05-18',
  updatedDate: '2026-12-28',
  category: 'Learning',
  readingTime: '5 min read',
  sections: [
    {
      paragraphs: [
        'A Snakes and Ladders board is a number line in disguise. Children move along it, count on it, and see that bigger numbers are further away. Researchers have tested whether that teaches them anything, and the answer is encouraging.',
      ],
    },
    {
      heading: 'What the research found',
      paragraphs: [
        'Psychologists Robert Siegler and Geetha Ramani [gave 88 preschool children short sessions with different games](https://www.edweek.org/education/study-board-games-boost-preschoolers-math-skills/2009/08). Children who played a number board game in a straight line did better at counting, naming numbers and comparing sizes than those who did other activities. They had played for only 15 to 20 minutes, five times.',
        'A later study at Carnegie Mellon found [an important condition](https://www.cmu.edu/news/stories/archives/2013/november/nov19_kidscount.html): just playing is not enough for some skills. Children need to pay attention to the numbers in the squares.',
      ],
    },
    {
      heading: 'The one change that matters: count on',
      paragraphs: [
        'Say a child is on 12 and rolls a 4. Most children count “1, 2, 3, 4” as they move. Ask them to say the squares instead: **“13, 14, 15, 16.”**',
        'That small change connects each step with a number on the line, and it is what adding really means. It feels slow at first. Take turns so the child hears you do it too.',
      ],
    },
    {
      heading: 'Activities by age',
      paragraphs: ['Use the same board and change the question.'],
      table: {
        caption: 'Simple ways to use one game. Ages are a guide.',
        headers: ['Age', 'Skill', 'Try this'],
        rows: [
          ['3 to 4', 'Seeing amounts', 'Say the dice number without counting the dots.'],
          ['4 to 6', 'Counting on', 'Say each square’s number out loud as you move.'],
          ['5 to 7', 'Adding', 'Say where you will land before you move.'],
          ['6 to 8', 'Subtracting', 'Work out how many squares a snake cost you.'],
          ['7 to 9', 'Finding the gap', 'Ask what roll you need to reach the next ladder.'],
          ['8 to 10', 'Chance', 'Record 30 rolls, draw a chart, and compare it with 1 in 6.'],
        ],
      },
    },
    {
      heading: 'Lessons that aren’t maths',
      paragraphs: [
        'The game is all luck, so a five-year-old can beat a grandparent. That makes it good practice for waiting for a turn, losing without a fuss, and winning kindly. A slide down a big snake is a safe way to learn that bad luck passes.',
      ],
    },
    {
      heading: 'Using the online game in class',
      paragraphs: [
        'You can [play on one screen](/play/offline) with no accounts and nothing to install, which suits an interactive whiteboard. Split the class into two to four teams and type team names. Before each roll, ask a team which numbers would be good or bad for them.',
        'Our game moves the tokens by itself. For children who are still learning to count, [a paper board](/printable-snake-and-ladder-board) is better, because they need to move the piece with their own hand.',
      ],
    },
  ],
  faqs: [
    {
      question: 'What age can children start playing Snakes and Ladders?',
      answer: 'Many children enjoy it from about 3 or 4 with an adult helping, and can play on their own once they know numbers up to 100, often around 6.',
    },
    {
      question: 'What does Snakes and Ladders teach?',
      answer: 'Counting, number order, adding and subtracting small numbers, simple chance, and taking turns.',
    },
    {
      question: 'How long should a session be?',
      answer: 'Keep it short. In the research, sessions were 15 to 20 minutes. If a game runs long, stop and let the player who is furthest ahead win.',
    },
  ],
  related: ['ultimate-strategy-guide', 'history-of-snakes-and-ladders', 'rise-of-online-board-gaming'],
}
