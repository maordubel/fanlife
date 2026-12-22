"""DUBEL's poses, said in directions (see rig.Pose): -y is forward, +z up, +x his left. A fourth number turns the bone about itself."""


def both(d, **k):
    """the same for the right side, mirrored"""
    out = dict(d)
    for n, v in k.items(): out[n + '.L'] = v; out[n + '.R'] = (-v[0], *v[1:3], *[-t for t in v[3:]])
    return out


SPHINX_HIND = dict(thigh=(.50, -.86, .20), shin=(.02, .90, -.52), hock=(.05, -1, -.02), foot=(.08, -1, -.02))
SPHINX = both({'hips': (0, 1, -.30), 'spine1': (0, -1, .19), 'spine2': (0, -1, .11), 'chest': (0, -1, .02), 'neck1': (0, -.72, .70), 'neck2': (0, -.55, .83), 'head': (0, -1, -.05),
               'tail1': (0, 1, -.75), 'tail2': (0, 1, -.95), 'tail3': (0, 1, -.75), 'tail4': (.1, 1, -.02), 'tail5': (.05, 1, .0)},
              **SPHINX_HIND, scapula=(.12, -.75, -.60), arm=(.05, .62, -.78), fore=(.02, -1, -.10), wrist=(.03, -1, -.10), toes=(.03, -1, -.03))

# on the bench, head turned to the lens
BENCH = {**SPHINX, 'neck1': (-.05, -.72, .68), 'neck2': (-.12, -.62, .74), 'head': (-1, -.12, -.12), 'ear.L': (.42, .10, 1), 'ear.R': (-.15, .30, 1)}
# front paws crossed over the edge, a yawn, eyes shut
YAWN = {**SPHINX, 'neck1': (-.05, -.60, .80), 'neck2': (-.12, -.42, .90), 'head': (-.50, -.86, .16), '@jaw': (0, -.62, -.95), '@lid.L': (0, -1, -.75), '@lid.R': (0, -1, -.75),
        'fore.L': (-.72, -.60, -.06), 'wrist.L': (-.50, -.45, -.80), 'toes.L': (-.45, -.55, -.75), 'fore.R': (.10, -1, -.22), 'wrist.R': (.06, -.85, -.55), 'toes.R': (.02, -.80, -.65),
        'tail1': (-.35, .8, -1), 'tail2': (-.7, .7, -.8), 'tail3': (-1, .1, -.3), 'tail4': (-.75, -.7, 0), 'tail5': (-.35, -1, 0)}
# on his left side, stretched, face tucked down to the cat
SIDE = {'hips': (0, 1, -.42), 'spine1': (0, -1, .10), 'spine2': (0, -1, -.06), 'chest': (0, -1, -.14), 'neck1': (0, -1, .02), 'neck2': (0, -1, .0), 'head': (.02, .04, -1),
        'tail1': (.0, .55, -.85), 'tail2': (0, .30, -1), 'tail3': (0, .32, -1), 'tail4': (.1, .30, -1), 'tail5': (.1, .20, -1),
        'scapula.R': (.10, -.15, -1), 'arm.R': (.10, .42, -.90), 'fore.R': (.28, -.70, -.70), 'wrist.R': (.10, .30, -.95), 'toes.R': (.05, .25, -.97),
        'scapula.L': (.02, -.10, -1), 'arm.L': (.0, .40, -.92), 'fore.L': (.0, -.55, -.83), 'wrist.L': (.0, .52, -.85), 'toes.L': (0, .35, -.93),
        'thigh.R': (.05, -.48, -.87), 'shin.R': (.22, .90, -.40), 'hock.R': (.15, .10, -1), 'foot.R': (.05, -.25, -.97),
        'thigh.L': (.02, -.55, -.83), 'shin.L': (.0, .82, -.55), 'hock.L': (0, .12, -1), 'foot.L': (0, -.25, -.97), 'ear.R': (-.55, .10, .8)}
