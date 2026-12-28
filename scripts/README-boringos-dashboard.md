# BoringOS dashboard / Worldnode

The bilingual website reads a same-origin runtime feed. If the feed is missing or has the
legacy commit-only shape, it displays the checked-in reviewed snapshot and explicitly
identifies the available live source commit separately. No browser calls to GitHub,
tracking or client-side credentials are needed.

After the existing server sync has updated its **clean BoringOS main checkout**, replace
the old commit-only JSON generation step (do not run both writers) with:

```sh
python3 /srv/www/dennishilk.github.io/scripts/sync-boringos-dashboard.py /path/to/boringos /srv/www/dennishilk.github.io
```

Use the actual existing BoringOS checkout path and existing unprivileged service account.
Do not place tokens on the website. The script does not pull, commit, push, or install
anything. The old feed remains intact if the export or media validation fails. Runtime
files are gitignored; old content-addressed PNGs remain available for cached feeds.

To include a newer CI build (optional), pass all three evidence files, obtained by an
authorized server-side process using the instructions in BoringOS's
[website README](https://github.com/dennishilk/boringos/blob/main/website/README.md):

```sh
python3 /srv/www/dennishilk.github.io/scripts/sync-boringos-dashboard.py /path/to/boringos /srv/www/dennishilk.github.io --ci-zip /private/artifact.zip --run-json /private/run.json --artifact-json /private/artifact.json
```

The upstream exporter validates the archive, run identity, ISO digest and test evidence.
Without these inputs, the upstream committed verified build snapshot is displayed;
the newest source commit is not treated as an automatically verified ISO. The UI
distinguishes physical M68 evidence from current QEMU tests and checks artifact expiry
at view time. A retention date is not a guarantee of download availability.

Check after deployment: open /boringos/live-status.json and confirm it contains
project, roadmap, screenshots, latest_verified_live_build, changelog_text and
local_screenshots. Both /boringos/ and /de/boringos/ should show the server-feed notice.
