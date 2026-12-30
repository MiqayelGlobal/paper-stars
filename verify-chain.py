"""Read-only cross-check of three public records. No account, wallet or signature."""
from json import dumps, loads
from pathlib import Path
from re import sub
from subprocess import check_output
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
CONTRACT = '0x96f77c57a9fd3c3bd9fa249ded3d81335bfd053b'
USDT = '0x55d398326f99059ff775485246999027b3197955'
TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'


def rpc(method, parameters):
    body = dumps(dict(jsonrpc='2.0', id=1, method=method, params=parameters)).encode()
    request = Request('https://bsc-dataseed.bnbchain.org', data=body,
                      headers={'Content-Type': 'application/json'})
    with urlopen(request, timeout=15) as response:
        reply = loads(response.read())
    if 'error' in reply:
        raise RuntimeError(reply['error'])
    return reply['result']


def verify(record):
    tx, log, block = (record[k] for k in ('hash', 'log', 'block'))
    url = f'https://explorer.anoma.net/transactions/56_{tx}_{log}'
    with urlopen(url, timeout=15) as response:
        page = response.read().decode()
    visible = ' '.join(sub(r'(?s)<[^>]+>', ' ', sub(
        r'(?s)<script.*?</script>', '', page)).split())
    for needle in [tx, f'Log Index {log}', f'Block: {block}', '2026-12-28']:
        if needle not in visible:
            raise ValueError(f'{url} missing {needle}')
    if f'https://bscscan.com/tx/{tx}' not in page:
        raise ValueError('Explorer links a different transaction')
    receipt = rpc('eth_getTransactionReceipt', [tx])
    if (receipt['transactionHash'] != tx or int(receipt['blockNumber'], 16) != block
            or receipt['status'] != '0x1' or receipt['to'] != CONTRACT):
        raise ValueError(f'Unexpected receipt for {tx}')
    if not any(int(e['logIndex'], 16) == log and e['address'] == CONTRACT for e in receipt['logs']):
        raise ValueError('Missing indexed contract event')
    transfers = [e for e in receipt['logs'] if e['topics'] and e['topics'][0] == TRANSFER]
    if record['usdt'] is None:
        if transfers or 'Deposits and withdrawals' in visible:
            raise ValueError('Unexpected public movement')
    else:
        if record['usdt'] != '2.017838' or 'Deposit 2.017838 USDT' not in visible:
            raise ValueError('Unexpected deposit label')
        if (len(transfers) != 1 or transfers[0]['address'] != USDT
                or int(transfers[0]['data'], 16) != 2017838000000000000):
            raise ValueError('Unexpected USDT transfer')
    print(f'PASS block {block}, Anoma log {log}, public transfer events {len(transfers)}')


if __name__ == '__main__':
    if rpc('eth_chainId', []) != '0x38':
        raise RuntimeError('Expected BNB Smart Chain mainnet')
    records = loads(check_output(['node', '-p', "JSON.stringify(require('./chain.js').cases)"], cwd=ROOT))
    if len(records) != 3:
        raise ValueError('Expected three exhibits')
    for exhibit in records:
        verify(exhibit)
