// The page of sounds, library.html: its words come from content/ui.json (words.js), and seconds are written with a point in English
import { LANG } from './words.js';
if (LANG === 'en') for (const s of document.querySelectorAll('li small')) s.firstChild.data = s.firstChild.data.replace(',', '.');
