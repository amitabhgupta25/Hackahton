# SIP Reality Check

**Live demo:** https://amitabhgupta25.github.io/Hackahton/

A goal planner for young Indian savers. Enter a goal in today's money and see what it will really cost on the day you need it, the monthly SIP that gets you there, and what waiting a few years does to that number.

Built for the JioCoder Hackathon, January 2027.

## The problem

Most people plan a goal with today's price. A ₹25 lakh home down payment feels like ₹25 lakh, but in 10 years, at 6% inflation, it costs about ₹44.8 lakh. Existing SIP calculators usually take a target amount and show the maturity value, and they leave out three things people need to see before they start:

1. What the goal will cost after inflation.
2. How much of the final corpus is their own money and how much is growth.
3. How much more they pay every month for each year they put off starting.

This is for students and early-career earners in India who are saving for a goal (emergency fund, wedding, home, retirement) and have not started a SIP yet.

## What it does

- Turns a goal in today's rupees into its price on the goal date.
- Calculates the monthly SIP needed, with optional existing savings and a yearly SIP step-up.
- Splits the final corpus into money you put in and growth.
- Charts your corpus against the rising price of the goal, with a year-by-year table.
- Shows the monthly SIP needed if you start today, in 1 year, 2 years or 3 years, with the goal date fixed.
- Four starting points: emergency fund, wedding, home down payment, retirement.

## How to try it

1. Open the live demo.
2. Pick a starting point, or type your own goal and years.
3. Read the headline for the real price, the blue card for the monthly SIP, and the "What waiting costs" table at the bottom.
4. Try moving the return and inflation sliders. The numbers update as you type.

## How it is calculated

- Goal price later: `goal × (1 + inflation)^years`
- Existing savings grow at the expected return for the same years and are subtracted from that price.
- The remaining gap is divided by the corpus a ₹1 monthly SIP would reach, which gives the SIP amount (the maths is linear, so this is exact).
- Yearly returns become monthly rates with `(1 + R)^(1/12) − 1`.
- Instalments are paid at the start of each month. A step-up raises the SIP by a fixed percentage every 12 months.
- Waiting keeps the goal date fixed and shortens the time the SIP has to grow.

The calculation code is in `planner.js`. `planner.test.js` checks it against the closed-form annuity formula and confirms the simulated corpus lands exactly on the inflated target.

## How to run it

No build step and no dependencies.

```bash
git clone https://github.com/amitabhgupta25/Hackahton.git
cd Hackahton
python3 -m http.server 8000     # then open http://localhost:8000
# or just open index.html in a browser
```

Run the tests with Node:

```bash
node planner.test.js
```

## Tech stack

HTML, CSS and vanilla JavaScript. The chart is hand-drawn SVG. Fonts (Bricolage Grotesque and Public Sans) load from Google Fonts, with system fonts as a fallback. Hosted on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styles |
| `app.js` | Form, chart and rendering |
| `planner.js` | The calculation code |
| `planner.test.js` | Tests for the calculation code |

## Disclaimer

An illustration, not investment advice. Return and inflation figures are assumptions you choose. Real markets do not grow in a straight line, and nothing here promises any return.
