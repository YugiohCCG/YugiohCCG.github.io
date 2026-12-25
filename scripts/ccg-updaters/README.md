# CCG Windows update feed

The Windows updater compares each CCG-owned file with the published manifest. It
uses HTTP range requests to download changed files from a versioned pack. It
verifies all downloads before applying them and saves replaced files to
`CCG-Backups` in the game folder. Files removed from the release remain on disk.

Build both update packs with Python 3.10 or later.

```powershell
python scripts/ccg-updaters/build_update_packs.py --mdpro4 <MDPro4-installer-payload> --omega 'public/CCG Downloads' --output <staging>
```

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

Compile `ccg-updater.iss` with Inno Setup 6 and `/DClient=mdpro4` or
`/DClient=omega`. Keep the generated executables available alongside the full
installers. Publishing payload updates does not require recompiling the updater.
