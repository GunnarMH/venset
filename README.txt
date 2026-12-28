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
photograph taken there.

The three lines at the upper right (or the key M) open the menu: night, the look of
an old photograph, and the family tree of Trygve and Martha. The keys N, O and T do
the same at any time; night or old time once more brings the day back. In a headset
X on the left controller opens the menu, the right one points and its trigger chooses;
the family tree lies on the page, so choosing it there leaves VR.

The tree is the page family-tree.html, which also works by itself, with
family-tree-poster.jpg to print. Both are made by build_tree.py in the folder venset-research/family-tree
from the ancestry ledger in venset-ancestors/research, and copied here by
viewer/scripts/pack.sh: change them there, not here.
