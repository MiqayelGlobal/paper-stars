# Paper Stars

Two receipts each match three subscription plans. Together they can reveal exactly which plan someone chose. Can you teach the lesson without identifying the customer?

Open [index.html](index.html) locally in a modern browser. Try the [draft editor](index.html#ed-lab), make a correction and compare the four outcomes. No installation or account is needed. Everything stays in the browser.

## What runs

This is a teaching simulation. Paper Stars uses two display helpers and an isolated receiver method from the Anoma SDK with inert dependencies. It never connects a wallet, submits transactions or proves the privacy of a real transfer. The exercises use invented records. AI assistance was used in development and testing.

## Verify

With Node 24 and Python 3.12, run the following in the project folder.

```sh
node --test *.cjs
python -B verify-sdk.py --published
```

The second command downloads the pinned SDK archive from npm, checks its integrity and compares the included functions and license. To verify offline use `python -B verify-sdk.py --archive PATH_TO_TGZ` with a local copy of the same archive.

## Licenses

Original project code is under the [MIT License](LICENSE). The code extracted from [@anomaorg/anoma-app-sdk 2.0.1](https://www.npmjs.com/package/@anomaorg/anoma-app-sdk/v/2.0.1) in [sdk-display.js](sdk-display.js) and [rehearsal.js](rehearsal.js) remains under [Apache 2.0](LICENSE-APACHE). The comments in those files identify the extracted code and describe the local wrappers.
