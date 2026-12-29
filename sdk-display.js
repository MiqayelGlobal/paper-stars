// @anomaorg/anoma-app-sdk 2.0.1, dist/index.js. Apache-2.0. See LICENSE-APACHE.
// Paper Stars extracted two unchanged functions and added this local wrapper.
'use strict'
;(function(){
const roundDecimalString = (amount, maxDecimals = 6) => {
	const [intPart, decPart] = amount.split(".");
	if (!decPart || decPart.length <= maxDecimals) return amount;
	const kept = `${intPart}${decPart.slice(0, maxDecimals)}`;
	const roundUp = Number(decPart[maxDecimals]) >= 5;
	const padded = (BigInt(kept.replaceAll(",", "")) + (roundUp ? 1n : 0n)).toString().padStart(maxDecimals + 1, "0");
	const splitAt = padded.length - maxDecimals;
	return `${padded.slice(0, splitAt)}.${padded.slice(splitAt)}`;
};
const formatTokenAmount = (amount, token, hideSymbol = false) => {
	const decimals = amount.split(".")[1];
	const symbol = hideSymbol ? "" : ` ${token.symbol.toUpperCase()}`;
	if ((decimals?.search(/[1-9]/) ?? -1) >= 6) return `${amount}${symbol}`;
	return `${roundDecimalString(amount, 6)}${symbol}`;
};
const display = Object.freeze({roundDecimalString, formatTokenAmount})
if (typeof module !== 'undefined') module.exports = display
else window.paperDisplay = display
})()
