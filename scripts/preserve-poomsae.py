"""Empacota somente os dossiês e evidências indicados. Requer o npm ci deste checkout."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import zipfile

MANIFEST = 'manifest.json'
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
        entries = json.loads(archive.read(MANIFEST))['files']
        expected = [entry['path'] for entry in entries] + [MANIFEST]
        if len(expected) != len(set(expected)) or sorted(archive.namelist()) != sorted(expected):
            raise ValueError('Manifesto e lista de arquivos divergem.')
        for entry in entries:
            data = archive.read(entry['path'])
            if len(data) != entry['bytes'] or hashlib.sha256(data).hexdigest() != entry['sha256']:
                raise ValueError('Falha de integridade em ' + entry['path'])
            if entry['kind'] == 'dossier' and inspect(data) != entry['study']:
                raise ValueError('A leitura do esquema diverge do manifesto.')
        return entries


def local_source(path, source_root):
    if path.is_absolute() or '..' in path.parts or any(part.startswith('.') for part in path.parts):
        raise ValueError('Use nomes relativos à pasta de origem, sem componentes ocultos.')
    candidate = source_root / path
    resolved = candidate.resolve(strict=True)
    if resolved != candidate or not resolved.is_relative_to(source_root):
        raise ValueError('A origem deve estar dentro da pasta indicada e sem links simbólicos.')
    return resolved


def dossier_files(path):
    if not path.is_dir():
        return [path]
    files = sorted(path.glob('*.json'))
    if not files:
        raise ValueError('Diretório de dossiês sem arquivos JSON.')
    return files


def read_source(path, kind, source_root):
    allowed = {'.json'} if kind == 'dossier' else {'.md', '.csv', '.json', '.txt'}
    path = local_source(path.relative_to(source_root), source_root)
    if path.suffix.lower() not in allowed or not path.is_file():
        raise ValueError('Origem ou extensão incompatível: ' + path.name)
    return path.read_bytes()


def collect(dossiers, evidence, source_root):
    inputs = [('dossier', file) for name in dossiers
              for file in dossier_files(local_source(name, source_root))]
    inputs.extend(('evidence', local_source(name, source_root)) for name in evidence)
    entries, files = [], {}
    for kind, path in inputs:
        name = kind + '/' + path.relative_to(source_root).as_posix()
        if name in files:
            raise ValueError('Arquivo de origem repetido: ' + name)
        data = read_source(path, kind, source_root)
        entry = {'kind': kind, 'path': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
        if kind == 'dossier':
            entry['study'] = inspect(data)
            entry['schema_status'] = 'PASS' if entry['study'] else 'FAIL'
        entries.append(entry)
        files[name] = data
    return entries, files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dossier', type=Path, action='append', default=[])
    parser.add_argument('--source-root', type=Path, default=ROOT / 'review-output',
                        help='Pasta privada que contém as entradas relativas (padrão: review-output).')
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
        entries, files = collect(args.dossier, args.evidence, args.source_root.resolve(strict=True))
        manifest = json.dumps({'version': 1, 'files': entries}, indent=2, ensure_ascii=False)
        # O_EXCL também preserva um arquivo criado por outro processo durante a coleta.
        fd = os.open(dest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'wb') as stream, zipfile.ZipFile(stream, 'w', zipfile.ZIP_DEFLATED) as archive:
            for name, data in files.items():
                archive.writestr(name, data)
            archive.writestr(MANIFEST, manifest.encode('utf-8'))
        verify(dest)
    failures = sum(entry.get('schema_status') == 'FAIL' for entry in entries)
    print(f'Leitura e SHA-256 conferidos em {len(entries)} arquivo(s). Dossiês inválidos: {failures}.')
    if failures:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
