"""Empacota somente os dossiês e evidências indicados. Requer o npm ci deste checkout."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
VALIDATE = """
import { parsePoomsaeDossier } from './src/lib/poomsae-dossier.ts';
const chunks = [];
for await (const part of process.stdin) chunks.push(part);
try {
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const study = parsePoomsaeDossier(input);
  console.log(JSON.stringify({
    schema: input.schemaVersion, slug: study.slug, coverage: study.coverage,
    synthetic: study.synthetic === true, movements: study.movements.length,
    discrepancies: input.discrepancies.length,
  }));
} catch {
  console.log('null');
}
"""


def inspect(data):
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', VALIDATE],
                            input=data, cwd=ROOT, capture_output=True, check=True)
    return json.loads(result.stdout)


def verify(path):
    with zipfile.ZipFile(path) as archive:
        entries = json.loads(archive.read('manifest.json'))['files']
        expected = [entry['path'] for entry in entries] + ['manifest.json']
        if len(expected) != len(set(expected)) or sorted(archive.namelist()) != sorted(expected):
            raise ValueError('Manifesto e lista de arquivos divergem.')
        for entry in entries:
            data = archive.read(entry['path'])
            if len(data) != entry['bytes'] or hashlib.sha256(data).hexdigest() != entry['sha256']:
                raise ValueError('Falha de integridade em ' + entry['path'])
            if entry['kind'] == 'dossier' and inspect(data) != entry['study']:
                raise ValueError('A leitura do esquema diverge do manifesto.')
        return entries


def collect(dossiers, evidence):
    inputs = []
    for path in dossiers:
        if path.is_symlink():
            raise ValueError('Indique diretamente o arquivo ou diretório de origem.')
        if path.is_dir():
            paths = sorted(path.glob('*.json'))
            if not paths:
                raise ValueError('Diretório de dossiês sem arquivos JSON.')
        else:
            paths = [path]
        inputs.extend(('dossier', item) for item in paths)
    inputs.extend(('evidence', item) for item in evidence)
    entries, files = [], {}
    for kind, path in inputs:
        if not path.is_file() or path.is_symlink():
            raise ValueError('Origem ausente ou não regular: ' + str(path))
        name = kind + '/' + path.name
        if name in files:
            raise ValueError('Nomes coincidentes: preserve as origens em pacotes separados.')
        data = path.read_bytes()
        entry = dict(kind=kind, path=name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
        if kind == 'dossier':
            entry['study'] = inspect(data)
            entry['schema_status'] = 'PASS' if entry['study'] else 'FAIL'
        entries.append(entry)
        files[name] = data
    return entries, files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dossier', type=Path, action='append', default=[])
    parser.add_argument('--evidence', type=Path, action='append', default=[])
    target = parser.add_mutually_exclusive_group(required=True)
    target.add_argument('--output', type=Path)
    target.add_argument('--verify', type=Path)
    args = parser.parse_args()
    if args.verify:
        if args.dossier or args.evidence:
            parser.error('--verify lê somente o pacote indicado.')
        entries = verify(args.verify)
    else:
        if not args.dossier and not args.evidence:
            parser.error('Indique pelo menos uma origem.')
        dest = args.output.resolve()
        if dest.is_relative_to(ROOT) and not dest.is_relative_to(ROOT / 'review-output'):
            parser.error('Use um destino privado fora do checkout ou em review-output.')
        entries, files = collect(args.dossier, args.evidence)
        manifest = json.dumps({'version': 1, 'files': entries}, indent=2, ensure_ascii=False)
        # O_EXCL também preserva um arquivo criado por outro processo durante a coleta.
        fd = os.open(dest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'wb') as stream, zipfile.ZipFile(stream, 'w', zipfile.ZIP_DEFLATED) as archive:
            for name, data in files.items():
                archive.writestr(name, data)
            archive.writestr('manifest.json', manifest.encode('utf-8'))
        verify(dest)
    failures = sum(entry.get('schema_status') == 'FAIL' for entry in entries)
    print(f'Leitura e SHA-256 conferidos em {len(entries)} arquivo(s). Dossiês inválidos: {failures}.')
    if failures:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
