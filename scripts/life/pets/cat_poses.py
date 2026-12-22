"""TUL's poses, said in directions (see rig.Pose): -y is forward, +z up, +x her left."""

# on her left side, curled round his face
CURL = {'hips': (0, 1, -.05), 'spine1': (0, -1, .10), 'spine2': (0, -1, -.02), 'chest': (0, -1, -.22), 'neck1': (0, -.85, -.55), 'neck2': (0, -.55, -.85), 'head': (.12, .18, -1, 70),
        'tail1': (0, .55, .85), 'tail2': (0, .85, .5), 'tail3': (0, 1, .1), 'tail4': (0, .9, -.4), 'tail5': (0, .6, -.8), 'tail6': (0, .25, -1),
        'thigh.R': (-.05, -.15, -1), 'shin.R': (.05, .62, .78), 'hock.R': (.05, .62, -.80), 'foot.R': (0, .55, -.85),
        'thigh.L': (.05, .05, -1), 'shin.L': (.0, .70, .70), 'hock.L': (0, .45, -.9), 'foot.L': (0, .60, -.8),
        'scapula.R': (-.05, -.55, -.80), 'arm.R': (-.10, .10, -1), 'fore.R': (.0, .55, -.85), 'wrist.R': (.02, 1, -.3), 'toes.R': (.05, 1, -.1),
        'scapula.L': (.05, -.85, -.50), 'arm.L': (.05, -.75, -.65), 'fore.L': (.05, -.10, -1), 'wrist.L': (0, -.05, -1), 'toes.L': (0, .1, -1)}
