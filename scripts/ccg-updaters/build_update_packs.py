import argparse
import hashlib
import json
import pathlib
import re
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument('--mdpro4', type=pathlib.Path)
parser.add_argument('--omega', type=pathlib.Path)
parser.add_argument('--output', type=pathlib.Path, required=True)
args = parser.parse_args()
if not args.mdpro4 and not args.omega:
    parser.error('give --mdpro4, --omega, or both')
args.output.mkdir(parents=True, exist_ok=True)

def write_pack(client, entries):
    files = []
    seen = set()
    with (args.output / f'{client}.pack').open('wb') as pack:
        for path, data in sorted(entries):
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
if args.omega:
    write_pack('omega', omega())
