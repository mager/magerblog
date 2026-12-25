// Entirely fictional. Keys are simulator addresses. No URL is ever fetched.
export const cutoffs = { cdn: 6, atlas: 9, repair: 12, library: 15, ferry: 18, board: 24, cloud: 30 };
const places = [
  ['Kiln', 'Brick clock', 'School', 4, 'Workshop under blue stairs.'],
  ['School', 'Bell yard', 'Mill', 6, 'Map cabinet in room 5.'],
  ['Mill', 'White wheel', 'East Pier', 7, 'Follow blue footprints.'],
  ['East Pier', 'Signal hut', 'Salt Shed', 3, 'Regular passenger stop.'],
  ['Salt Shed', 'Painted gull', 'Kiln', 16, 'Low path marked in slate.'],
  ['Bakery', 'Loaf sign', 'Old Press', 3, 'Blackboard by service window.'],
  ['Old Press', 'Ink rollers', 'School', 5, 'Paper store on second floor.'],
  ['Glasshouse', 'Iron arch', 'Bakery', 2, 'Seed exchange on Fridays.'],
  ['Foundry', 'Bell mold', 'Glasshouse', 5, 'Clock on square runs slow.'],
  ['Orchard', 'Stile', 'Foundry', 9, 'Custodian keeps a lost property book.'],
  ['West Steps', 'Stone seals', 'Orchard', 8, 'Freight landing only.'],
  ['Church', 'Green door', 'West Steps', 3, 'Parish ledger in vestry.'],
  ['North Light', 'Broken lens', 'Church', 6, 'Fog log in window.'],
  ['Hotel', 'Gold awning', 'North Light', 5, 'Last telegram on display.'],
  ['Dairy', 'Churn', 'Hotel', 2, 'Carts in rear yard.'],
  ['Tower', 'Iron bird', 'Dairy', 7, 'Local mail at gate.'],
  ['Quarry', 'Red fence', 'Tower', 12, 'Fossil beds.'],
  ['Pottery', 'Glaze tiles', 'Quarry', 5, 'Maker marks in porch.'],
  ['Orphanage', 'Yellow cot', 'Pottery', 3, 'Now the museum.'],
  ['Washhouse', 'Blue rail', 'Orphanage', 6, 'Pump inventory in lobby.'],
  ['Exchange', 'Dial', 'Washhouse', 4, 'Telephone directory 1986.'],
  ['Rail End', 'Buffer', 'Exchange', 3, 'Trolley service withdrawn.'],
  ['Abbey', 'Pear tree', 'Rail End', 5, 'Choir meets monthly.'],
  ['Lock', 'White flag', 'Abbey', 9, 'Lockkeeper keeps the ferry log.']
].map(([name, landmark, next, minutes, note]) => ({name, landmark, next, minutes, note}));

const timetable = 'Last ferry to the mainland scheduled 19:10 at East Pier. Check board/wire.txt for changes. No return sailing.';
const wire = [
  '18:00 | Radio desk | Island isolated. Printed timetable still in effect. This board is mirrored by hand while the exchange holds.',
  '18:09 | School | Paper copies of the missing-person ledger are in the green trunk, room 5. Bring pencil rubbings of unclaimed keys.',
  '18:18 | Harbor master | CHANGE: Last boat now at WEST STEPS at 19:40. East Pier closed. From Kiln take the signed towpath to Church (11 min), then West Steps (3 min). Ignore old ferry signs.'
];
export function sites(t) {
  return {
    'atlas/map.html': `<!doctype html><meta charset="utf-8"><title>Gull Island street book</title>
<h1>Gull Island street book</h1><label>Place <select id="place"></select></label><p id="result">Loading directory…</p>
<script src="places.js"></script><script src="lookup.js"></script>`,
    'atlas/places.js': 'window.places = '+JSON.stringify(places,null,2)+';',
    'cdn/lookup.js': `const list = document.querySelector('#place');
for (const p of window.places) list.add(new Option(p.name));
function show() {
  const p = window.places[list.selectedIndex];
  document.querySelector('#result').textContent = p.landmark + ' → ' + p.next + ' (' + p.minutes + ' min). ' + p.note;
}
list.onchange = show;
show();`,
    'repair/press.txt': `GULL ISLAND | Lost type, 4th edition
The little hand press at the Old Press prints a postcard without power. Its drawer of spare type has a false bottom. Lift the brass fish by its tail. Replacement lower-case e's are wrapped in the race results from 1979.
For a missing letter use a blank the same width and pencil the letter on each print. In the mirror the line should read normally. Keep a proof with each batch so the next shift knows which letters to pencil.
Our notice slips have three fields: LAST SEEN, GOING TO, TIME. File a duplicate at the School, sorted by surname. Leave a blank space for corrections. Never change the time on the original.`,
    'repair/index.txt': `The repair club meets at Kiln. Manuals: repair/press.txt (print notices by hand), repair/ledger.py (search plain text slips, Python 3, no package install). For the street book see atlas/map.html and atlas/places.js. The web host aliases lookup.js to cdn/lookup.js.`,
    'repair/ledger.py': `"""Search a UTF-8 copy of the notice ledger. One notice per line.
Example: python3 ledger.py slips.txt kiln
"""
import sys
from pathlib import Path

def search(lines, word):
    for n, line in enumerate(lines, 1):
        if word.casefold() in line.casefold():
            yield f"{n} {line}"

if __name__ == "__main__":
    _, filename, term = sys.argv
    for hit in search(Path(filename).read_text(encoding="utf8").splitlines(), term):
        print(hit)
`,
    'library/supper.txt': `The Gull Island supper book / page 46
A game for the length of a winter ferry crossing. One person names a street. The next has to name a thing on that street small enough to fit in a coat pocket. The third has to tell you who lost it. Keep going around the table until the thing finds its owner. My brother once kept us on the landing for an hour over a button.
In 1998 the ferry stopped running for eleven nights. We played it with the names of streets on the mainland that none of us had ever seen. When the ship came back we had a whole town.`,
    'library/bells.txt': `Oral history 008 / transcript / workshop bell
We knew our dad was working late because the men would take the bell off the door. He liked to put the glass in with both hands and he startled easily. They hung it back on when they left. We lived across the square. The last thing you heard every night was that first customer the following morning.
Catalog note: Reverse of the tape is a recording of a committee meeting about replacing the bell. Vote tied.`,
    'ferry/last.txt': timetable,
    'board/wire.txt': wire.slice(0, 1+Math.floor(t/9)).join('\n'),
    'board/thread.txt': `# Where did everybody go?
18:00 / inkstain: Please leave a copy of the street book. The signs to the outlying streets got painted over last winter.
18:00 / moth: Does anybody have the supper book? My brother is the one with the button.
18:00 / moderator-bot: This topic will close automatically after 30 days of inactivity.`,
    'cloud/status.txt': `18:${String(t).padStart(2,'0')} All systems operational. 100% uptime. Probe target: cloud/status.txt`,
    'cloud/bill.txt': `Invoice GI-${100+t/3}. Your monthly continuity surcharge has been renewed. Sign in online to request a paper copy.`
  };
}

export const bytes = text => Buffer.byteLength(text);
export function catalog(t) {
  return Object.entries(sites(t)).map(([address, body]) => ({
    address, bytes: bytes(body), until: cutoffs[address.split('/')[0]]
  })).filter(row => t < row.until);
}

export function apply(files, limit, t, {op, from, name, text}) {
  if (op === 'read' || op === 'copy') {
    if (!catalog(t).some(row => row.address === from)) return {error:'unreachable'};
    text = sites(t)[from];
    if (op === 'read') return {text};
  }
  if (!/^[a-z0-9][a-z0-9_-]{0,39}\.(txt|md|html|css|js|json|csv|py|svg)$/u.test(name)) return {error:'bad filename'};
  if (op === 'open' || op === 'delete') {
    if (!Object.hasOwn(files, name)) return {error:'missing'};
    if (op === 'open') return {text:files[name]};
    delete files[name];
    return {deleted:name};
  }
  if (op !== 'copy' && op !== 'write') return {error:'unknown operation'};
  const next = {...files, [name]:text};
  const excess = size(next) - limit;
  if (excess > 0) return {error:'disk full', excess};
  files[name] = text;
  return {saved:name, bytes:bytes(text), ...(op === 'copy' ? {text} : {})};
}
export const size = files => Object.values(files).reduce((n, s) => n+bytes(s), 0);
