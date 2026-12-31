VENSET - the farmhouse, to walk through

This folder is a complete web page. It needs no network, but a browser does not
let a page opened straight from the disk read its own files. So either

  put the folder on a web host and open its address, or
  run   python3 -m http.server   in this folder and open http://localhost:8000

The museum speaks Norwegian. English is one choice away: the link at the foot of the
start page, or the last line of the menu (Norsk brings the Norwegian back). The choice
is remembered, and holds for every page in the folder.

On Windows the program VensetMuseum.exe does the same without any of this.

A phone or a Quest on the same network opens http://<address of this computer>:8000
(VR needs https, or localhost over a cable).

Mouse to look, W A S D or arrows to walk, Shift to run, Home back to the front door.
Where a small ring glows on the floor, a round button appears, and Space shows the
photograph taken there. In the living room the same button, with a loudspeaker on it,
turns the radio in the corner on and off. While the radio is on or near, keys 1 to 7
choose a station: 1 the waltzes, 2 to 6 the five volumes read aloud, 7 the hiss
between; a small round button with the station's number, above the large one, steps to
the next. At the bookshelves in the living room and in the bedroom above, the round
button becomes a book and opens the library: a page of its own, with the picture and
the brief first and More details beyond. Keys 1 to 5 choose a volume there, and a
small button above the round one opens the next.

Six cupboards in the house hold a side quest: the tall one in the corner of the rose
bedroom, the one in the utility room, the painted chest in the hall, the small one at
the top of the stairs, the old one with two doors just inside the living room and the
one with glass doors under the ships. Stand before one and the round button becomes a
star; it, or the key F, opens the side quest found there. A framed card on the button
means a few lines about that very spot (or C); one is in the living room, the others
lie in the yard, in the fields and by the road, each at a ring of light on the ground
with a few sparks rising from it. A small picture means the photograph album on the kitchen table (or P).
Where two such things stand close together, a small button above the round one opens
the second.

The three lines at the upper right (or the key M) open the menu: night, the look of
an old photograph, the family tree of Trygve and Martha, the sound on or off, Freewalk,
and the other language. Freewalk is the house alone: no rings, no buttons, nothing to
open; the same line of the menu, which then reads Museum, brings everything back, and
the choice is remembered. The keys N, O, T and L do the same at any time (L for lyd; S also while the menu is open,
otherwise it walks backwards); night or old time once more brings the day back. In a headset
X on the left controller opens the menu, the right one points and its trigger chooses;
the family tree lies on the page, so choosing it there leaves VR.

library.html lists every sound in the folder audio, with a player for each. Most were
made in code; three are old or free recordings, credited there.

The tree is the page family-tree.html, which also works by itself, with
family-tree-poster.jpg to print. Both are made by build_tree.py in the folder venset-research/family-tree
from the ancestry ledger in venset-ancestors/research, and copied here by
viewer/scripts/pack.sh: change them there, not here. The library is the page
volumes.html with its pictures in covers/, the side quests the page sidequests.html
with theirs in quest-covers/; both are made by viewer/scripts/ from the texts in
content/. The album is the page album.html with its photographs in album/: newspaper
pictures and family copies whose rights are not cleared for publication.
Everything written is in content/, in Norwegian and English: the words of the pages
(ui.json), the framed cards, the album's captions, the volumes, the side quests and
the scripts of the radio programmes.
