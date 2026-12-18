"""Check or export self-contained vector kit layers."""
from argparse import ArgumentParser
from copy import deepcopy
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

SVG = '{http://www.w3.org/2000/svg}'
ET.register_namespace('', SVG[1:-1])
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
ET.register_namespace('inkscape', 'http://www.inkscape.org/namespaces/inkscape')
DEFINITIONS = {SVG + name for name in ('defs', 'style', 'title', 'desc')}
PAINT = {SVG + name for name in ('path', 'polygon', 'use', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'text')}
REQUIRED_LAYERS = {'shirt-body', 'sleeves', 'collar'}
NON_VECTOR = {SVG + name for name in ('image', 'feImage', 'foreignObject')}
RESOURCE_URL = re.compile(r'''url\(\s*['"]?([^'"\s)]+)''', re.IGNORECASE)


def check_vector(svg, root):
    if root.tag != SVG + 'svg' or not root.get('viewBox'):
        raise ValueError(f'{svg}: expected an SVG with a viewBox')
    for node in root.iter():
        if node.tag in NON_VECTOR:
            element = node.tag.removeprefix(SVG)
            raise ValueError(f'{svg}: <{element}> is incompatible with vector-only artwork')
        for attr, value in node.attrib.items():
            if attr.rsplit('}', 1)[-1] in {'href', 'src'} and not value.strip().startswith('#'):
                raise ValueError(f'{svg}: artwork must use local fragment references')
            if any(not match.startswith('#') for match in RESOURCE_URL.findall(value)):
                raise ValueError(f'{svg}: artwork must use local fragment references')
        if node.tag == SVG + 'style' and node.text:
            if re.search(r'@import\b', node.text, re.IGNORECASE) or any(
                not match.startswith('#') for match in RESOURCE_URL.findall(node.text)
            ):
                raise ValueError(f'{svg}: stylesheet contains a non-local resource')


def layer_tree(node, selected):
    if node is selected or node.tag in DEFINITIONS:
        return deepcopy(node)
    children = [branch for child in node if (branch := layer_tree(child, selected)) is not None]
    if not children:
        return None
    clone = ET.Element(node.tag, node.attrib)
    clone.extend(children)
    return clone


def read_layers(svg):
    original = ET.parse(svg).getroot()
    check_vector(svg, original)
    layers = {}
    for group in original.iter(SVG + 'g'):
        key = group.get('data-layer')
        if not key or not re.fullmatch(r'[a-z][a-z0-9-]*', key):
            continue
        if any(child is not group and child.get('data-layer') for child in group.iter()):
            raise ValueError(f'{svg}: layer {key} contains another named layer')
        if not any(child.tag in PAINT for child in group.iter()):
            continue
        if key in layers:
            raise ValueError(f'{svg}: duplicate layer {key}')
        layers[key] = group
    missing = REQUIRED_LAYERS - layers.keys()
    if missing:
        raise ValueError(f'{svg}: missing artwork for {", ".join(sorted(missing))}')
    return original, layers


def package(svg, folder):
    original, layers = read_layers(svg)
    folder.mkdir(parents=True, exist_ok=True)
    for name, group in layers.items():
        layer = layer_tree(original, group)
        ET.ElementTree(layer).write(folder / (name + '.svg'), encoding='utf-8', xml_declaration=True)
    (folder / 'index.json').write_text(json.dumps({
        'id': original.get('data-kit') or svg.stem,
        'viewBox': original.get('viewBox'),
        'layers': [{'id': key, 'file': key + '.svg'} for key in layers],
    }, indent=2) + '\n', encoding='utf-8')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('svg', nargs='+', type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--out', type=Path)
    mode.add_argument('--check', action='store_true', help='Validate without writing layer files')
    args = parser.parse_args()
    if args.out and len({path.stem.casefold() for path in args.svg}) != len(args.svg):
        parser.error('Input filenames must have distinct stems when exporting to a shared folder')
    errors = []
    for path in args.svg:
        try:
            if args.check:
                read_layers(path)
            else:
                package(path, args.out / path.stem)
        except (ET.ParseError, OSError, ValueError) as error:
            errors.append(str(error))
    if errors:
        parser.exit(1, '\n'.join(errors) + '\n')


if __name__ == '__main__':
    main()
