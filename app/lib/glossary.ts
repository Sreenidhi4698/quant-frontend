/**
 * Plain-English definitions for every piece of jargon the interface uses.
 *
 * Rule for writing these: a definition must not contain another term that
 * itself needs looking up. Someone who has never bought a share should be able
 * to read one of these and understand the number next to it. Where a value has
 * a "good" direction that is not obvious, say so — that is usually the part
 * people actually want to know.
 */

export type Definition = { term: string; short: string; more?: string };

export const GLOSSARY: Record<string, Definition> = {
  /* --- the ranking --------------------------------------------------- */
  decile: {
    term: "Group",
    short: "We sort all companies by how steadily their price rose over the past year, then split them into ten equal groups. Group 10 rose the most, group 1 the least.",
    more: "Being in group 10 does not mean a share will rise. It only says what it has done so far.",
  },
  rank: {
    term: "Rank",
    short: "This stock's position when every stock is sorted strongest to weakest. #1 is the strongest.",
  },
  momentum: {
    term: "Change over the past year",
    short: "How much the price rose from twelve months ago to one month ago.",
    more: "The most recent month is deliberately skipped, because very recent moves tend to reverse. Stocks that have been rising over the medium term have historically kept doing so slightly more often than not. Our list of stocks is sorted by this.",
  },
  reversal: {
    term: "1-week reversal",
    short: "How much the price moved in the last five trading days, used in reverse: a sharp recent fall counts as a small positive.",
    more: "Very short-term moves often bounce back. This is only used in the 7-day signal, where it measurably helped.",
  },
  roseShare: {
    term: "How many rose",
    short: "Out of 100 companies in this group in the past, how many had a higher price by the end.",
  },
  histReturn: {
    term: "Average past change",
    short: "What stocks ranked in this group actually went on to return, on average, in the past.",
    more: "This is a description of history, not a forecast for this particular stock. Individual outcomes vary enormously around the average.",
  },
  universe: {
    term: "Universe",
    short: "The full set of stocks being ranked against each other on a given day.",
  },

  /* --- track record ---------------------------------------------------- */
  hitRate: {
    term: "How often it was right",
    short: "The share of predictions that ended up pointing the right way. A coin flip is 50%.",
    more: "Because the market rises more often than it falls, roughly 52-55% happens by default. A hit rate has to beat that base rate, not 50%, to mean anything.",
  },
  rankIC: {
    term: "Rank IC",
    short: "How well the ordering matched what actually happened. 0 means no better than shuffling the list at random.",
    more: "Above 0.02 is a real but small edge; above 0.05 is good. This app currently measures about 0.015 out of sample — genuine, but below the level worth trusting heavily.",
  },
  icIR: {
    term: "IC stability",
    short: "How consistent the signal is from day to day rather than working occasionally and failing often.",
    more: "A high average with low consistency usually means a few lucky days are carrying the result.",
  },
  decileSpread: {
    term: "Decile spread",
    short: "The gap between what the strongest tenth returned and what the weakest tenth returned.",
    more: "This is the number that decides whether a signal is worth acting on: it has to exceed what trading costs you, which in India is roughly 0.25% each round trip.",
  },
  outOfSample: {
    term: "Out of sample",
    short: "Tested only on data the method never saw while it was being built.",
    more: "Results measured on data a model was fitted to always look better than reality. Every performance figure in this app is measured out of sample.",
  },
  nextDayRange: {
    term: "Next-day range",
    short: "Two prices that the next closing price should fall between, about 9 times out of 10.",
    more: "It is wide for stocks that have been jumping around and narrow for calm ones. About 1 time in 10 the price should land outside, and on days when the whole market jumps, many more will.",
  },
  resultsDay: {
    term: "Results day",
    short: "The day a company publishes its sales and profit for the last three months.",
    more: "Prices jump about twice as far as usual right after results. In testing, ranges that ignored the date held only 65% of the time then; ranges that allow for it held 89%.",
  },
  worldLink: {
    term: "Measured link",
    short: "A world price, like oil, that this stock has reliably followed or moved against.",
    more: "With hundreds of stocks and several world prices, some pairs match by luck. A link is shown only if it is too strong to be luck and points the same way in both the older and the newer half of the data.",
  },
  coverage: {
    term: "Landed inside",
    short: "How often the real price ended up inside the predicted range. The goal is 90%.",
    more: "Higher is not better: 100% would mean the ranges are too wide to be useful. The aim is to stay at 90% while making them narrower.",
  },
  rangeWidth: {
    term: "Typical range",
    short: "How far above or below today's price the range usually reaches. Smaller is more useful.",
  },
  mae: {
    term: "Average error",
    short: "How far the predictions landed from the real answer, on average, ignoring direction.",
  },

  /* --- price & chart ---------------------------------------------------- */
  sma50: {
    term: "50-day average",
    short: "The average closing price over the last fifty trading days.",
    more: "It smooths out day-to-day noise. Price above the line is generally read as an uptrend, below it as a downtrend.",
  },
  volBand: {
    term: "Usual range",
    short: "The range the price has usually traded in recently. Near the top edge is unusually high for this stock; near the bottom, unusually low.",
  },
  atr: {
    term: "Typical daily range",
    short: "How much this stock's price normally moves in a single day.",
    more: "Used to size stop levels. A jumpy stock is given more room before a stop triggers, so it is not sold out of a position by ordinary wobble.",
  },
  beta: {
    term: "Beta",
    short: "How much this stock tends to move when the whole market moves. Above 1 means it swings more than the market; below 1, less.",
  },
  week52: {
    term: "52-week high / low",
    short: "The highest and lowest price over the past year.",
  },

  /* --- fundamentals ----------------------------------------------------- */
  pe: {
    term: "P/E ratio",
    short: "The share price divided by one year's profit per share. Roughly how many years of current profit you are paying for.",
    more: "A high number means investors expect growth, or that the shares are expensive. It is only meaningful compared with similar companies, which is why this app always shows it against the sector.",
  },
  forwardPe: {
    term: "Forward P/E",
    short: "The same idea as P/E, but using analysts' estimate of next year's profit rather than last year's.",
  },
  pb: {
    term: "Price / book",
    short: "The share price compared with the company's net assets — what would be left if it sold everything and paid its debts.",
    more: "Below 1 means the market values the company at less than its assets on paper. Common for banks; unusual elsewhere.",
  },
  peg: {
    term: "PEG",
    short: "The P/E ratio divided by the growth rate. It asks whether a high price is justified by fast growth.",
    more: "Below 1 is often called cheap for the growth on offer. It relies on a growth estimate, so treat it as a rough guide.",
  },
  roe: {
    term: "Return on equity",
    short: "Profit as a percentage of the shareholders' money in the business. Higher means the company turns capital into profit more efficiently.",
  },
  netMargin: {
    term: "Net margin",
    short: "How much of every rupee of sales ends up as profit after all costs and taxes.",
  },
  opMargin: {
    term: "Operating margin",
    short: "How much of every rupee of sales is left after running costs, before interest and tax.",
  },
  revGrowth: {
    term: "Revenue growth",
    short: "How much sales grew compared with the same period a year earlier.",
  },
  earningsGrowth: {
    term: "Earnings growth",
    short: "How much profit grew compared with a year earlier. Can be negative even while sales rise, if costs rose faster.",
  },
  debtEquity: {
    term: "Debt / equity",
    short: "How much the company has borrowed compared with the shareholders' money in it. Higher means more borrowed, which magnifies both gains and trouble.",
  },
  marketCap: {
    term: "Market value",
    short: "What the whole company is worth at today's share price — the price of one share times the number of shares.",
  },
  sectorPercentile: {
    term: "Sector percentile",
    short: "Where this value sits among companies in the same industry. The 70th percentile means it beats 70 out of every 100 peers.",
    more: "A raw ratio means little on its own. A software company and a bank have completely different normal ranges, so comparison is only useful within a sector.",
  },

  /* --- the thesis -------------------------------------------------------- */
  thesis: {
    term: "How it looks",
    short: "The reasons for owning this stock, broken into parts so you can see what the argument actually rests on.",
  },
  tested: {
    term: "Tested",
    short: "This part of the case has been measured against history and shown to carry some real, if small, predictive value.",
  },
  contextOnly: {
    term: "Background",
    short: "Useful background, but this app has not shown it predicts anything. Shown so you can judge for yourself, not because it is evidence.",
  },
  falsifier: {
    term: "Signs that this has changed",
    short: "Specific things that, if they happen, mean the reason for buying no longer holds.",
    more: "Deciding this in advance is what stops a story being rewritten after the fact to justify holding on. The app checks these every day.",
  },
  sentiment: {
    term: "Sentiment",
    short: "Whether a headline reads as positive or negative about the company, scored automatically from -1 to +1.",
    more: "It reflects the tone of the writing, not whether the news will move the price.",
  },

  /* --- exits ------------------------------------------------------------- */
  trailingStop: {
    term: "Trailing stop",
    short: "A sell level that follows the price up but never moves down. It locks in gains and limits how much of a rise you hand back.",
  },
  hardStop: {
    term: "Hard stop",
    short: "A fixed level below your purchase price where the position is sold to stop a loss growing.",
  },
  profitTarget: {
    term: "Profit target",
    short: "A level of gain at which the rules say to take the profit.",
  },
  timeStop: {
    term: "Time stop",
    short: "Selling because the idea has had long enough to work and has not. The money is better used elsewhere.",
  },

  /* --- portfolio & tax --------------------------------------------------- */
  costBasis: {
    term: "Cost basis",
    short: "What you actually paid, including fees. Profit is measured from this number, not from the price alone.",
  },
  fifo: {
    term: "FIFO",
    short: "First in, first out. When you sell part of a holding, the oldest shares you bought count as the ones sold.",
    more: "This is the method Indian tax rules use, and it decides whether a sale is taxed at the short-term or long-term rate.",
  },
  stcg: {
    term: "STCG",
    short: "Short-term capital gains tax — applies when you sell listed shares within twelve months of buying them. Currently 20%.",
  },
  ltcg: {
    term: "LTCG",
    short: "Long-term capital gains tax — applies after you have held listed shares for more than twelve months. Currently 12.5%, with an annual exemption.",
    more: "Holding a profitable position past the twelve-month mark can be worth more than the price move itself. The app flags when a sell signal fires close to that date.",
  },
  unrealised: {
    term: "Unrealised",
    short: "Profit or loss on shares you still hold. It is only on paper until you actually sell.",
  },
  realised: {
    term: "Realised",
    short: "Profit or loss you have actually locked in by selling. This is what gets taxed.",
  },
};

export const g = (key: keyof typeof GLOSSARY) => GLOSSARY[key];
