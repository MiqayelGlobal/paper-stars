# Paper Stars

Two receipts each match three subscription plans. Together they can reveal exactly which plan someone chose. Can you teach the lesson without identifying the customer?

Open [index.html](index.html) locally in a modern browser. Try the [draft editor](index.html#ed-lab), make a correction and compare the four outcomes. No installation or account is needed. Everything stays in the browser.

## What runs

This is a teaching simulation. Paper Stars uses two display helpers and an isolated receiver method from the Anoma SDK with inert dependencies. It never connects a wallet, submits transactions or proves the privacy of a real transfer. The classroom stories are fictional. The three exhibits in the on-chain exercise use public records. AI assistance was used in development and testing.

## What can you prove?

Open [the three exhibits](index.html#chain). On 28 December 2026 UTC, BNB Smart Chain recorded three transactions that [Anoma Explorer](https://explorer.anoma.net/) indexes. The first exhibit includes a public deposit of 2.017838 USDT. The others have no token transfer event. A missing log cannot establish a zero payment. Calling the same contract cannot establish a shared customer.

These are independent public records. There is no claim they came from the AnomaPay interface, share a user, or form a single payment trail. See [AnomaPay's visibility model](https://docs.anoma.net/anoma-pay-privacy-guarantees) for the distinction between deposits and internal payments.

Choose a caption, correct it if needed and continue. The first answer per exhibit stays in memory until reset or reload. The optional text download contains the three first choices, checked answers, score and public references. It includes no names or timestamps. A self-check cannot authenticate a participant or establish learning gains.

To reproduce the evidence check, run `python -B verify-chain.py` with Node and network access. It compares each public Anoma Explorer page with its successful BNB mainnet receipt, including contract, block, log index and transfer events. Service outages or page layout changes can interrupt this optional check. The lesson itself runs offline.

## Verify

With Node 24 and Python 3.12, run the following in the project folder.

```sh
node --test *.cjs
python -B verify-sdk.py --published
```

The second command downloads the pinned SDK archive from npm, checks its integrity and compares the included functions and license. To verify offline use `python -B verify-sdk.py --archive PATH_TO_TGZ` with a local copy of the same archive.

## Licenses

Original project code is under the [MIT License](LICENSE). The code extracted from [@anomaorg/anoma-app-sdk 2.0.1](https://www.npmjs.com/package/@anomaorg/anoma-app-sdk/v/2.0.1) in [sdk-display.js](sdk-display.js) and [rehearsal.js](rehearsal.js) remains under [Apache 2.0](LICENSE-APACHE). The comments in those files identify the extracted code and describe the local wrappers.
