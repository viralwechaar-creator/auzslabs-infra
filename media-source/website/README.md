# Website source media

Full-resolution originals behind `site/assets/`'s web-optimized clips and photos: seven stock
videos and six stock photographs (all Pexels, free to use), re-encoded to 1080p (H.264, CRF 22)
and resized to a 2400px long edge (JPEG, quality 85) from their original 4K/high-megapixel
masters. Kept as plain files in regular Git -- no Git LFS, no chunking -- since every file is
now well under GitHub's 100MB limit (largest is 13.6MB).

Original sizes before this compression pass, for reference: the seven videos totalled 328MB
(up to 4096x2160 UHD); the six photos totalled 13MB (up to 6720x4480). Compressed here to 55MB
total, an 84% reduction, with no visible quality loss at the resolution these are ever displayed.

Clip IDs map to usage: 6754828, 13737126, 3997179 and 7505108 supply the homepage spotlight
cards; 7680111, 7287924 and 7308102 supply the homepage gallery.
