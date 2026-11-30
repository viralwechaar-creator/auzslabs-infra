# Website source media

This archive preserves the seven original videos and six original photographs. The website serves its browser-ready media from `site/assets/` in regular Git.

Five of the original videos use Git LFS. Download them with:

```bash
git lfs pull --include="media-source/website/*.mp4"
```

The other two originals are stored as lossless chunks. Reassemble and verify them with:

```bash
node media-source/website/restore-chunked.mjs
```

Reassembled files go in `media-source/website/restored/`. The restore command verifies the full byte size and SHA-256 digest before writing each video.

The first four source clips (6754828, 13737126, 3997179, and 7505108) supply the homepage spotlight cards. Clips 7680111, 7287924, and 7308102 supply the homepage gallery.
