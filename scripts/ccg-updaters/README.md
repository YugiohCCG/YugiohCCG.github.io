# CCG Windows update feed

The Windows updater compares each CCG-owned file with the published manifest. It
uses HTTP range requests to download changed files from a versioned pack. It
verifies all downloads before applying them and saves replaced files to
`CCG-Backups` in the game folder. Files removed from the release remain on disk.

Build the update packs with Python 3.10 or later. The first command makes the
approved MDPro4 payload and the `public/CCG Downloads/MDPro4` files from an
up-to-date game folder. MDPro4 card fixes are made there, so running
`package_mdpro4_ccg.py` or the Omega release pipeline afterwards replaces them
with older conversions. Leave out `--mdpro4` or `--omega` to build one client.

```powershell
python scripts/package_mdpro4_install.py --game <MDPro4 folder> --payload <MDPro4-installer-payload>
python scripts/package_mdpro4_bots.py --game <MDPro4 folder> --core-license <ygopro-core LICENSE> --payload <MDPro4-bots-payload>
python scripts/ccg-updaters/build_update_packs.py --mdpro4 <MDPro4-installer-payload> --mdpro4-bots <MDPro4-bots-payload> --omega 'public/CCG Downloads' --previous <mdpro4-vN.json> --previous <omega-vN.json> --output <staging>
```

The Solo bots have a feed of their own, `mdpro4-bots-v<N>`. Never put bot files in
the `mdpro4` feed: updaters before 1.1.0 reject a manifest that names them and would
stop updating cards. Updater 1.1.0 reads both feeds when its bots box is ticked.

Always pass the live manifests as `--previous`. They keep changed files together in
the pack. Without them an update can need hundreds of requests, which GitHub blocks
with error 429.

Use the same approved MDPro4 payload that goes into the offline installer and the
release ZIPs that are used by the Omega installer. Each pack contains the complete
current set for its client, so users can update from any older version directly.

Rename the two files for each client to `<client>-v<N>.pack` and
`<client>-v<N>.json`, increasing the number for that client. On the GitHub
release tagged `ccg-update-feed`, upload the pack first and upload the matching
manifest once the pack upload finishes. The updater picks the highest manifest
version for its client. Leave at least the previous pack and manifest available
for users with updates in progress. To roll back a published payload, upload the
previous payload under a higher version number.

Compile `../ccg-mdpro4-offline-installer.iss` with `/DPayload=<MDPro4-installer-payload>`
and `/DBots=<MDPro4-bots-payload>`
for the full MDPro4 installer. Compile `ccg-updater.iss` with Inno Setup 6 and `/DClient=mdpro4` or
`/DClient=omega`. Keep the generated executables available alongside the full
installers. Publishing payload updates does not require recompiling the updater.
