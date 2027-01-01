import argparse
import hashlib
import json
import pathlib
import re
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument('--mdpro4', type=pathlib.Path)
parser.add_argument('--mdpro4-bots', type=pathlib.Path, help='folder made by package_mdpro4_bots.py')
parser.add_argument('--omega', type=pathlib.Path)
parser.add_argument('--previous', type=pathlib.Path, action='append', default=[],
                    help='manifest that the new pack replaces, named <client>-v<N>.json')
parser.add_argument('--output', type=pathlib.Path, required=True)
args = parser.parse_args()
if not args.mdpro4 and not args.mdpro4_bots and not args.omega:
    parser.error('give --mdpro4, --mdpro4-bots or --omega')
args.output.mkdir(parents=True, exist_ok=True)

def order(client, entries):
    # The updater downloads neighbouring changed files in one request, and GitHub
    # blocks players who send too many. Newly changed files go first, followed by
    # the rest in their previous order, so changes from each release stay together.
    entries = sorted(entries)
    previous = {}
    for manifest in args.previous:
        if manifest.name.startswith(f'{client}-v'):
            files = json.loads(manifest.read_text(encoding='ascii'))['files']
            previous = {f['path']: (index, f['sha256']) for index, f in enumerate(files)}
    def position(entry):
        index, digest = previous.get(entry[0], (-1, ''))
        return index if digest == hashlib.sha256(entry[1]).hexdigest() else -1
    return sorted(entries, key=position)

def write_pack(client, entries):
    files = []
    seen = set()
    with (args.output / f'{client}.pack').open('wb') as pack:
        for path, data in order(client, entries):
            if path.lower() in seen or not data:
                raise ValueError(path)
            seen.add(path.lower())
            files.append(dict(path=path, offset=pack.tell(), size=len(data),
                              sha256=hashlib.sha256(data).hexdigest()))
            pack.write(data)
    (args.output / f'{client}.json').write_text(
        json.dumps(dict(schema=1, size=sum(f['size'] for f in files), files=files)),
        encoding='ascii')

def mdpro4():
    groups = {'Expansions': r'CCG_MDPro4\.cdb|strings\.conf|CCG_Banlist\.lflist\.conf',
              'Expansions/script': r'[\w-]+\.lua',
              'Expansions/pics': r'\d+\.jpg', 'Picture/Art': r'\d+\.jpg'}
    for folder, pattern in groups.items():
        matching = [p for p in (args.mdpro4 / folder).iterdir()
                    if p.is_file() and re.fullmatch(pattern, p.name)]
        if not matching:
            raise ValueError(f'Empty payload group: {folder}')
        for file in matching:
            yield f'{folder}/{file.name}', file.read_bytes()

def mdpro4_bots():
    # update.ps1 only accepts the files that package_mdpro4_bots.py collects.
    for file in (args.mdpro4_bots / 'AquamarineBot').rglob('*'):
        if file.is_file():
            yield file.relative_to(args.mdpro4_bots).as_posix(), file.read_bytes()

def omega():
    root = 'YGO Omega_Data/Files'
    sources = [('Databases', 'CCG_Database/CCG_Database.zip', r'CCG_v1\.db'),
               ('Scripts', 'CCG_Scripts/CCG_Scripts.zip', r'[\w-]+\.lua'),
               ('Arts', 'YGO_Omega_Images_v1.zip', r'\d+\.jpg')]
    for segment in ['Pics', 'Holograms']:
        ext = 'jpg' if segment == 'Pics' else 'png'
        for part in range(1, 4):
            sources.append((segment, f'YGO_Omega_Images/YGO_Omega_{segment}_v{part}.zip',
                            rf'\d+\.{ext}'))
    for target, archive, pattern in sources:
        with zipfile.ZipFile(args.omega / archive) as bundle:
            for name in bundle.namelist():
                if not re.fullmatch(pattern, name):
                    raise ValueError(f'Unexpected entry in {archive}: {name}')
                yield f'{root}/{target}/{name}', bundle.read(name)
    banlist = 'CCG_Banlist.lflist.conf'
    yield f'{root}/Banlists/{banlist}', (args.omega / 'CCG_Banlist' / banlist).read_bytes()

if args.mdpro4:
    write_pack('mdpro4', mdpro4())
if args.mdpro4_bots:
    write_pack('mdpro4-bots', mdpro4_bots())
if args.omega:
    write_pack('omega', omega())
