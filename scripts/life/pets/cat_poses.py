"""TUL's poses, said in directions (see rig.Pose): -y is forward, +z up, +x her left."""

# on her left side, curled round his face
CURL = {'hips': (0, 1, -.05), 'spine1': (0, -1, .10), 'spine2': (0, -1, -.02), 'chest': (0, -1, -.22), 'neck1': (0, -.85, -.55), 'neck2': (0, -.55, -.85), 'head': (.12, .18, -1, 70),
        'tail1': (0, .55, .85), 'tail2': (0, .85, .5), 'tail3': (0, 1, .1), 'tail4': (0, .9, -.4), 'tail5': (0, .6, -.8), 'tail6': (0, .25, -1),
        'thigh.R': (.02, .25, -1), 'shin.R': (.05, 1, .10), 'hock.R': (.05, 1, -.50), 'foot.R': (0, .9, -.6),
        'thigh.L': (.05, .30, -1), 'shin.L': (.0, 1, .22), 'hock.L': (0, 1, -.62), 'foot.L': (0, .9, -.7),
        'scapula.R': (-.05, -.55, -.80), 'arm.R': (-.10, .10, -1), 'fore.R': (.0, .55, -.85), 'wrist.R': (.02, 1, -.3), 'toes.R': (.05, 1, -.1),
        'scapula.L': (.05, -.85, -.50), 'arm.L': (.05, -.75, -.65), 'fore.L': (.05, -.10, -1), 'wrist.L': (0, -.05, -1), 'toes.L': (0, .1, -1)}

# asleep on the sofa by herself: a ring, nose to tail. Her left side is down, so +x is towards the cushion
RING = {'hips': (0, .50, -.86), 'spine1': (0, -1, .28), 'spine2': (0, -1, -.36), 'chest': (0, -.62, -.78), 'neck1': (.05, -.30, -.95), 'neck2': (.10, .10, -1), 'head': (.16, .72, -.68, 24), '@lid.L': (0, -.55, -1), '@lid.R': (0, -.55, -1),
        'tail1': (.15, .15, -1), 'tail2': (.20, -.35, -.95), 'tail3': (.12, -.75, -.66), 'tail4': (.02, -1, -.20), 'tail5': (-.02, -.95, .30), 'tail6': (-.05, -.75, .65),
        'thigh.R': (.18, -.75, -.62), 'shin.R': (.22, .72, -.66), 'hock.R': (.18, -.92, -.35), 'foot.R': (.10, -1, -.10),
        'thigh.L': (.0, -.62, -.78), 'shin.L': (.0, .66, -.74), 'hock.L': (.0, -.90, -.42), 'foot.L': (.0, -1, -.10),
        'scapula.R': (.10, .10, -1), 'arm.R': (.22, .95, .10), 'fore.R': (.24, .62, -.76), 'wrist.R': (.10, .95, -.10), 'toes.R': (.05, 1, .15),
        'scapula.L': (.0, .05, -1), 'arm.L': (.0, .92, .10), 'fore.L': (.0, .42, -.90), 'wrist.L': (.0, .90, -.40), 'toes.L': (0, 1, .0)}
