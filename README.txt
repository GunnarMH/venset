VENSET - the farmhouse, to walk through

This folder is a complete web page. It needs no network, but a browser does not
let a page opened straight from the disk read its own files. So either

  put the folder on a web host and open its address, or
  run   python3 -m http.server   in this folder and open http://localhost:8000

On Windows the program VensetMuseum.exe does the same without any of this.

A phone or a Quest on the same network opens http://<address of this computer>:8000
(VR needs https, or localhost over a cable).

Mouse to look, W A S D or arrows to walk, Shift to run, Home back to the front door.
Where a small ring glows on the floor, a round button appears, and Space shows the
photograph taken there. In the living room the same button, with a loudspeaker on it,
turns the radio in the corner on and off.

The three lines at the upper right (or the key M) open the menu: night, the look of
an old photograph, the family tree of Trygve and Martha, and the sound on or off. The
keys N, O, T and L do the same at any time (L for lyd; S also while the menu is open,
otherwise it walks backwards); night or old time once more brings the day back. In a headset
X on the left controller opens the menu, the right one points and its trigger chooses;
the family tree lies on the page, so choosing it there leaves VR.

library.html lists every sound in the folder audio, with a player for each. Most were
made in code; three are old or free recordings, credited there.

The tree is the page family-tree.html, which also works by itself, with
family-tree-poster.jpg to print. Both are made by build_tree.py in the folder venset-research/family-tree
from the ancestry ledger in venset-ancestors/research, and copied here by
viewer/scripts/pack.sh: change them there, not here.
