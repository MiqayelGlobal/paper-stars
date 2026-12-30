# Paper Stars

Two receipts each match three subscription plans. Together they can reveal exactly which plan someone chose. Can you teach the lesson without identifying the customer?

Open [index.html](index.html) locally in a modern browser. Try the [draft editor](index.html#ed-lab), make a correction and compare the four outcomes. No installation or account is needed. The lesson stays offline.

## Before sending

[Spot the switch](addresses.html) asks a different question. If a printer confirms one Pay Address and a new invoice contains a different one, can both pass the checksum? Try Switch, Typo and Match. Correcting an answer preserves your first choice for the current exercise. The example addresses use invented bytes, including dummy keys. They are only format fixtures.

**Compare locally** checks two full public strings locally, including whitespace. A match proves only text equality and SDK format. It says nothing about ownership, valid keys or the safety of a payment. Confirm the reference through a trusted channel. Never paste a secret. The page makes no network requests after loading, never initiates a transaction and clears both fields when leaving the comparison.

**Check a list of invoices** compares up to 50 pairs of public addresses. Try the built-in swap. Both destinations are correctly encoded, each belongs on the other invoice, and neither is repeated. A duplicate check alone would miss it. For a local list, paste two tab-separated columns without headers or identifying details. The report gives row numbers for exact swaps, other reference matches, repeated destinations and malformed inputs. Verify the original references through a trusted channel. The report cannot detect a compromised reference list.

The offline bundle in `address-sdk.js` contains the Pay Address functions from `@anomaorg/anoma-app-sdk` 2.0.1. To inspect provenance, verify the npm archive with `verify-sdk.py --published` using Python, then take the UTF-8 slice of `package/dist/index.js` starting at `const getCrc32 =` and ending immediately before the first `//#endregion` after `function isValidPayAddress`. Compare its SHA-256 with the bundle header. Imports are bs58 6.0.0, base-x 5 and crc-32 1.2.2, bundled for ES2020 using esbuild 0.25.12. Dependency notices are in the bundle. Run `node --test address.test.cjs` to check the examples, all truncated prefixes and a substitution at every character position.

## Check the public record

[Open the optional receipt reader](check.html). Pick an example or paste a public Anoma Explorer BNB transaction link. Only pressing the check button contacts the public BNB RPC endpoint. It sees your IP address and the transaction hash. No wallet or signature is needed.

The reader checks the reported chain, successful transaction, destination adapter, event signature and log index. It then cross-checks the transaction's position in the block returned by the same node. A single USDT movement is displayed in exact token units. No Transfer event means the receipt has no such event, not that somebody paid zero. The label cannot establish which interface the sender used or what they bought. This is a single-provider consistency check.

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
