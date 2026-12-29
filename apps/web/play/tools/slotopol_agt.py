#!/usr/bin/env python3
"""
Converts Slotopol's AGT-style game maths (MIT, https://github.com/slotopol/server, kept in this repository's branch
`backup/before-slotopol-restore-2026-11-18` under services/slot-engine/game/slot) into the JSON our house slot engine
reads (apps/api/app/Platform/Slots/House/Agt/data/<slug>.json). Only numbers are taken: symbols, pay tables, lines,
reel strips at one RTP. No art, names of art or code is copied.

    python3 apps/web/play/tools/slotopol_agt.py sevenhot seven-hot "Seven Hot"
"""
import json
import re
import subprocess
import sys
from pathlib import Path

BRANCH = 'backup/before-slotopol-restore-2026-11-18'
BASE = 'services/slot-engine/game/slot'
OUT = Path(__file__).resolve().parents[4] / 'apps/api/app/Platform/Slots/House/Agt/data'
TARGET_RTP = 96.0
# Reel sets whose published figure is wrong: every other Merry Christmas set equals the exact enumeration to the last
# digit, this one gives 95.960043 %.
MISLABELLED = {'merrychristmas': {95.951355}}


def show(path: str) -> str:
    return subprocess.run(['git', 'show', f'{BRANCH}:{path}'], capture_output=True, text=True, check=True).stdout


def lines_table(name: str) -> list[list[int]]:
    src = show(f'{BASE}/lines.go')
    m = re.search(rf'var {name} = \[\.\.\.\]Linex\{{(.*?)\n\}}', src, re.S)
    if not m:
        raise SystemExit(f'lines table {name} not found')
    return [[int(n) - 1 for n in row.split(',')] for row in re.findall(r'\{([\d, ]+)\}', m.group(1))]


def main(game: str, slug: str, title: str, lnum: int | None = None) -> None:
    rule = show(f'{BASE}/agt/{game}/{game}_rule.go')
    link = show(f'{BASE}/agt/{game}/{game}_link.go')
    data = show(f'{BASE}/agt/{game}/{game}_data.yaml')

    consts = dict(re.findall(r'(\w+)\s*=\s*(\d+)', rule.split('var ReelsMap')[0]))
    m = re.search(r'\t((?:\w+, )+\w+) += ((?:\d+, )+\d+)', rule)  # wild, scat = 1, 2 · wild, scat1, scat2 = 1, 2, 3
    if m:
        consts.update(zip(m.group(1).split(', '), m.group(2).split(', ')))

    sx = int(re.search(r'SX: +(\d+)', link).group(1))
    sy = int(re.search(r'SY: +(\d+)', link).group(1))
    lnum = lnum or int(re.search(r'LNum: (\d+)', link).group(1))

    symbols, line_pay = [], []
    # Three-reel games: one pay per symbol, for the whole line.
    whole = re.search(r'var LinePay = \[sn\]float64\{(.*?)\n\}', rule, re.S)
    for pay, name in re.findall(r'(\d+),\s*//\s*\d+\s+([^\n(]+)', whole.group(1)) if whole else []:
        symbols.append(name.strip().replace(' ', '-'))
        line_pay.append([0] * (sx - 1) + [int(pay)] if int(pay) else [])
    pay_block = '' if whole else re.search(r'var LinePay = \[sn\]\[\d\]float64\{(.*?)\n\}', rule, re.S).group(1)
    for row, name in re.findall(r'\{([^}]*)\},\s*//\s*\d+\s+([^\n(]+)', pay_block):
        symbols.append(name.strip().replace(' ', '-'))
        nums = [float(x) for x in row.split(',') if x.strip()]
        line_pay.append([int(x) if x == int(x) else x for x in nums] + [0] * (sx - len(nums)) if nums else [])
    def scatter_pays(name: str) -> list[float]:
        table = re.search(rf'var {name} = \[\d\]float64\{{([^}}]*)\}}', rule)
        return [float(x) for x in table.group(1).split(',')] if table else []

    # Two scatters (Shining Stars): the second pays only when the first doesn't.
    two = 'scat2' in consts
    scat, scat_pay = ('scat1', scatter_pays('ScatPay1')) if two else ('scat', scatter_pays('ScatPay'))

    # Free games: `free.awards` = games won by scatter count. Scatters pay times the total bet, also
    # in Ice Ice Ice, whose scanner says `g.Bet * 10` without the line count: only 10 × the total bet gives its published
    # RTP (all 21³ screens: 95.825632 %, against 93.039 % for 10 × a line bet). A rule that looks at FSR has a wild that stands in only during free games.
    free = None
    fs = re.search(r'count := g\.SymNum\(scat\); count (?:==|>=) (\d)', rule)
    if fs and re.search(r'\bFS: ', rule):
        need = int(fs.group(1))
        total = re.search(r'const pay, fs = (\d+), (\d+)', rule)
        inline = re.search(r'Pay: g\.Bet \* (\d+),.*?FS:  (\d+)', rule, re.S)
        if not total and not inline:
            raise SystemExit('free games this converter does not know')
        pay = int((total or inline).group(1))
        scat_pay = [0.0] * (need - 1) + [float(pay)]
        free = {
            'awards': [0] * (need - 1) + [int((total or inline).group(2))],
            **({'wild_mode': 'substitute'} if 'g.FSR > 0' in rule else {}),
        }
    elif re.search(r'count := g\.SymNum\(scat\); count > 0', rule):
        # Scatters that only give free games: one each (Panda), or a fixed number however many land (Santa).
        fixed = re.search(r'\bFS:  (\d+),', rule)
        free = {'awards': [int(fixed.group(1))] if fixed else list(range(1, sx * sy + 1))}
    elif re.search(r'\bFS: ', rule):
        raise SystemExit('free games this converter does not know')

    # Mini reels (Egypt): three reels of three symbols beside the game; three alike multiply the whole win.
    mini = [int(x) for x in re.findall(r'case \d+:\s+return (\d+)', rule)] if 'g.Mini[' in rule else None

    if 'sx != syml && sx != wild' in rule:
        wild_mode = 'line_wild'  # the first symbol sets the line; a wild on the line counts as it and never pays itself
    elif 'reelwild' in rule:
        wild_mode = 'expanding'  # a wild anywhere on reels 2–4 turns the whole reel wild; the wild itself pays nothing
    elif 'numw' in rule:
        wild_mode = 'substitute'  # stands in for line symbols, and pays its own run when that pays more
    elif 'sx == wild' in rule and 'g.FSR > 0' not in rule:
        wild_mode = 'substitute'  # three-reel games (Panda): three wilds are the only run a wild has of its own
    else:
        wild_mode = 'none'

    # Fill multiplier: whole reels of one symbol multiply every line win. Cherry Hot counts the full reels from the
    # left (×3…×5 for 3…5 reels); Valentine's Day counts them around the middle reel (×2…×4 for 3…5 reels).
    fill = None
    fm = re.search(r'func \(g \*Game\) FillMult\(\).*?var sym = g\.Grid\[(\d)\]\[(\d)\].*?sym < (\d+) \|\| sym > (\d+)', rule, re.S)
    if fm:
        fill = {
            'from': 'left' if fm.group(1) == '0' else 'center',
            'symbols': list(range(int(fm.group(3)) - 1, int(fm.group(4)))),
        }

    # Double Ice: the whole screen of one symbol doubles the line wins.
    fm = re.search(r'func \(g \*Game\) FillMult\(\).*?var sym = g\.Grid\[0\]\[0\]\s+if sym < (\d+) \{', rule, re.S)
    if fm and sx == 3:
        fill = {'from': 'all', 'symbols': list(range(int(fm.group(1)) - 1, len(symbols)))}

    lines_name = re.search(r'slot\.(BetLines\w+)', rule)
    if lines_name:
        all_lines = lines_table(lines_name.group(1))
    else:  # the game's own table
        own = re.search(r'var BetLines = \[\]slot\.Linex\{(.*?)\n\}', rule, re.S).group(1)
        all_lines = [[int(n) - 1 for n in row.split(',')] for row in re.findall(r'\{([\d, ]+)\}', own)]

    # Reel sets keyed by their exact RTP; take the one closest to 96 % without going over 96.5 %.
    sets = {}
    for key, body in re.findall(r'\n([\d.]+):\n((?:  - \[[^\]]*\][^\n]*\n?)+)', data):  # a reel may end with '# length'
        sets[float(key)] = [[int(n) - 1 for n in r.split(',')] for r in re.findall(r'\[([^\]]*)\]', body)]
    rtp = min((k for k in sets if k <= 96.5 and k not in MISLABELLED.get(game, set())), key=lambda k: abs(k - TARGET_RTP))

    out = {
        'source': f'Slotopol (MIT) game/slot/agt/{game}, reels at {rtp}% RTP',
        'slug': slug,
        'title': title,
        'cols': sx,
        'rows': sy,
        'lines': all_lines[:lnum],
        # The whole table: Slotopol's published RTP is computed over it (the tests check the port against that).
        'lines_all': all_lines,
        'symbols': symbols,
        'line_pay': line_pay,
        'scatter': int(consts[scat]) - 1 if scat in consts else None,
        'scatter_pay': scat_pay,
        **({'scatter2': int(consts['scat2']) - 1, 'scatter2_pay': scatter_pays('ScatPay2')} if two else {}),
        'wild': int(consts['wild']) - 1 if 'wild' in consts else None,
        'wild_mode': wild_mode,
        'fill': fill,
        **({'mini': mini} if mini else {}),
        **({'free': free} if free else {}),
        'rtp': rtp,
        'reels': sets[rtp],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{slug}.json').write_text(json.dumps(out, indent=1) + '\n')
    print(f'{slug}: {sx}x{sy}, {lnum} lines, {len(symbols)} symbols, wild {wild_mode}, RTP {rtp}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else None)
