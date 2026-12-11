"""Export named kit SVG layers, retaining ancestor transforms and SVG definitions."""
from argparse import ArgumentParser
from copy import deepcopy
from pathlib import Path
import base64
import json
import mimetypes
import re
import xml.etree.ElementTree as ET

SVG = '{http://www.w3.org/2000/svg}'
ET.register_namespace('', SVG[1:-1])
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
ET.register_namespace('inkscape', 'http://www.inkscape.org/namespaces/inkscape')
DEFINITIONS = {SVG + name for name in ('defs', 'style', 'title', 'desc')}
PAINT = {SVG + name for name in ('path', 'polygon', 'use', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'image', 'text')}


def layer_tree(node, selected):
    if node is selected or node.tag in DEFINITIONS:
        return deepcopy(node)
    children = [branch for child in node if (branch := layer_tree(child, selected)) is not None]
    if not children:
        return None
    clone = ET.Element(node.tag, node.attrib)
    clone.extend(children)
    return clone


def package(svg, folder, public):
    original = ET.parse(svg).getroot()
    layers = {}
    for group in original.iter(SVG + 'g'):
        key = group.get('data-layer')
        if not key or not re.fullmatch(r'[a-z][a-z0-9-]*', key):
            continue
        if not any(child.tag in PAINT for child in group.iter()):
            continue
        if key in layers:
            raise ValueError(f'{svg}: duplicate layer {key}')
        layers[key] = layer_tree(original, group)
    if not layers:
        raise ValueError(f'{svg}: no separable artwork')
    folder.mkdir(parents=True, exist_ok=True)
    for name, root in layers.items():
        for node in root.iter(SVG + 'image'):
            for attr, url in node.attrib.copy().items():
                if not attr.endswith('href') or not url.startswith('/') or url.startswith('//'):
                    continue
                path = (public / url[1:]).resolve()
                if not path.is_relative_to(public) or not path.is_file():
                    raise ValueError(f'{svg}: unresolved local artwork {url}')
                fmt = mimetypes.guess_type(path)[0] or 'application/octet-stream'
                node.set(attr, f'data:{fmt};base64,' + base64.b64encode(path.read_bytes()).decode('ascii'))
        ET.ElementTree(root).write(folder / (name + '.svg'), encoding='utf-8', xml_declaration=True)
    (folder / 'index.json').write_text(json.dumps({
        'id': original.get('data-kit') or svg.stem,
        'viewBox': original.get('viewBox'),
        'layers': [{'id': key, 'file': key + '.svg'} for key in layers],
    }, indent=2) + '\n', encoding='utf-8')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('svg', nargs='+', type=Path)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    public = Path('public').resolve()
    for path in args.svg:
        package(path, args.out / path.stem, public)


if __name__ == '__main__':
    main()
